class TicTacToeGame {
    constructor() {
        this.currentPlayer = 'X';
        this.board = Array(9).fill(null);
        this.moveHistory = { X: [], O: [] };
        this.globalOrder = 0;
        this.gameOver = false;
        this.scores = { X: 0, O: 0, D: 0 };
        this.gameMode = 'pvp';
        this.difficulty = 'hard';
        this.aiThinking = false;
        this.moveCount = 0;
        this.winLines = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];
        this.symbols = { X: '❌', O: '⭕' };
        this.elements = {
            board: document.getElementById('board'),
            diffSelector: document.getElementById('diffSelector'),
            labelX: document.getElementById('label-x'),
            labelO: document.getElementById('label-o'),
            status: document.getElementById('status'),
            infoX: document.getElementById('info-x'),
            infoO: document.getElementById('info-o'),
            countX: document.getElementById('count-x'),
            countO: document.getElementById('count-o'),
            scoreX: document.getElementById('score-x'),
            scoreO: document.getElementById('score-o'),
            scoreD: document.getElementById('score-d'),
            resetBtn: document.getElementById('resetBtn')
        };

        this.bindEvents();
        this.createBoard();
        this.updateInfo();
    }

    bindEvents() {
        document.querySelectorAll('.mode-btn').forEach(button => {
            button.addEventListener('click', () => this.setMode(button.dataset.mode));
        });
        document.querySelectorAll('.diff-btn').forEach(button => {
            button.addEventListener('click', () => this.setDifficulty(button.dataset.difficulty));
        });
        this.elements.resetBtn.addEventListener('click', () => this.resetGame());
    }

    setMode(mode) {
        this.gameMode = mode;
        document.querySelectorAll('.mode-btn').forEach((button, index) => {
            button.classList.toggle('active', (index === 0 && mode === 'pvp') || (index === 1 && mode === 'pve'));
        });
        this.elements.diffSelector.classList.toggle('hidden', mode === 'pvp');
        this.elements.labelX.textContent = '玩家1';
        this.elements.labelO.textContent = mode === 'pve' ? '机器人' : '玩家2';
        this.resetGame();
    }

    setDifficulty(diff) {
        this.difficulty = diff;
        document.querySelectorAll('.diff-btn').forEach(button => {
            button.classList.toggle('active', button.textContent.includes(
                diff === 'easy' ? '简单' : diff === 'medium' ? '中等' : '困难'
            ));
        });
        this.resetGame();
    }

    createBoard() {
        this.elements.board.innerHTML = '';
        for (let index = 0; index < 9; index++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.index = index;
            cell.addEventListener('click', () => this.handleClick(index));
            this.elements.board.appendChild(cell);
        }
    }

    handleClick(index) {
        if (this.gameOver || this.aiThinking) return;
        if (this.board[index] !== null) return;
        if (this.gameMode === 'pve' && this.currentPlayer === 'O') return;

        this.makeMove(index);
    }

    makeMove(index) {
        const player = this.currentPlayer;
        const history = this.moveHistory[player];

        let removedIndex = -1;
        if (history.length >= 3) {
            removedIndex = history.shift();
            const removedCell = this.getCell(removedIndex);
            const piece = removedCell.querySelector('.piece');
            if (piece) {
                piece.style.animation = 'fadeOut 0.3s ease forwards';
            }
        }

        this.globalOrder++;
        this.moveCount++;
        this.board[index] = { player: player, order: this.globalOrder };
        history.push(index);

        const delay = removedIndex >= 0 ? 300 : 0;

        this.setBoardDisabled(true);

        setTimeout(() => {
            if (removedIndex >= 0) {
                this.board[removedIndex] = null;
                this.renderCell(removedIndex);
            }
            this.renderCell(index, true);
            this.clearLastMoveHighlight();
            this.getCell(index).classList.add('last-move');
            this.updateAllCellStyles();
            this.updateInfo();

            const winResult = this.checkWin(player);
            if (winResult) {
                this.gameOver = true;
                this.highlightWin(winResult);
                const label = this.gameMode === 'pve' && player === 'O' ? '🤖 机器人' : this.symbols[player];
                this.elements.status.innerHTML = `${label} 获胜！🎉`;
                this.scores[player]++;
                this.updateScores();
                this.setBoardDisabled(false);
                return;
            }

            this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
            this.updateTurnStatus();
            this.updateAllCellStyles();
            this.setBoardDisabled(false);

            if (this.gameMode === 'pve' && this.currentPlayer === 'O' && !this.gameOver) {
                this.aiTurn();
            }
        }, delay);
    }

    updateTurnStatus() {
        if (this.gameMode === 'pve' && this.currentPlayer === 'O') {
            this.elements.status.innerHTML = '<span class="thinking-indicator">🤖 机器人思考中...</span>';
        } else {
            this.elements.status.innerHTML = `轮到 ${this.symbols[this.currentPlayer]} 下棋`;
        }
    }

    getCell(index) {
        return document.querySelectorAll('.cell')[index];
    }

    renderCell(index, isNew = false) {
        const cell = this.getCell(index);
        const data = this.board[index];
        cell.innerHTML = '';
        cell.className = 'cell';
        if (data) {
            cell.classList.add('taken');
            const pieceEl = document.createElement('span');
            pieceEl.className = 'piece';
            if (isNew) pieceEl.classList.add('fade-in');
            pieceEl.textContent = this.symbols[data.player];
            cell.appendChild(pieceEl);
        }
    }

    clearLastMoveHighlight() {
        document.querySelectorAll('.cell.last-move').forEach(cell => cell.classList.remove('last-move'));
    }

    updateAllCellStyles() {
        ['X', 'O'].forEach(player => {
            const history = this.moveHistory[player];
            history.forEach((pos, index) => {
                const cell = this.getCell(pos);
                const piece = cell.querySelector('.piece');
                if (!piece) return;
                piece.classList.remove('oldest', 'second');
                cell.classList.remove('will-remove');
                if (history.length >= 3) {
                    if (index === 0) {
                        piece.classList.add('oldest');
                        if (this.currentPlayer === player) cell.classList.add('will-remove');
                    } else if (index === 1) {
                        piece.classList.add('second');
                    }
                } else if (history.length === 2 && index === 0) {
                    piece.classList.add('second');
                }
            });
        });
        this.elements.infoX.classList.toggle('active', this.currentPlayer === 'X');
        this.elements.infoO.classList.toggle('active', this.currentPlayer === 'O');
    }

    updateInfo() {
        this.elements.countX.textContent = this.moveHistory.X.length;
        this.elements.countO.textContent = this.moveHistory.O.length;
    }

    checkWin(player) {
        for (const line of this.winLines) {
            if (line.every(index => this.board[index] && this.board[index].player === player)) return line;
        }
        return null;
    }

    checkWinBoard(board, player) {
        for (const line of this.winLines) {
            if (line.every(index => board[index] && board[index].player === player)) return true;
        }
        return false;
    }

    highlightWin(line) {
        line.forEach(index => this.getCell(index).classList.add('winning'));
    }

    updateScores() {
        this.elements.scoreX.textContent = this.scores.X;
        this.elements.scoreO.textContent = this.scores.O;
        this.elements.scoreD.textContent = this.scores.D;
    }

    setBoardDisabled(disabled) {
        document.querySelectorAll('.cell').forEach(cell => {
            if (disabled) cell.classList.add('disabled');
            else cell.classList.remove('disabled');
        });
    }

    resetGame() {
        this.currentPlayer = 'X';
        this.board = Array(9).fill(null);
        this.moveHistory = { X: [], O: [] };
        this.globalOrder = 0;
        this.moveCount = 0;
        this.gameOver = false;
        this.aiThinking = false;
        this.createBoard();
        this.updateInfo();
        this.elements.status.innerHTML = '轮到 ❌ 下棋';
        this.elements.infoX.classList.add('active');
        this.elements.infoO.classList.remove('active');
    }

    aiTurn() {
        this.aiThinking = true;
        this.setBoardDisabled(true);

        const thinkTime = 400 + Math.random() * 400;
        setTimeout(() => {
            if (this.gameOver) {
                this.aiThinking = false;
                return;
            }

            let move;
            if (this.difficulty === 'easy') {
                move = this.aiEasy();
            } else if (this.difficulty === 'medium') {
                move = Math.random() < 0.6 ? this.aiHard() : this.aiEasy();
            } else {
                move = this.aiHard();
            }

            this.aiThinking = false;
            this.setBoardDisabled(false);
            if (move !== -1 && move !== undefined) {
                this.makeMove(move);
            }
        }, thinkTime);
    }

    aiEasy() {
        const empty = [];
        for (let index = 0; index < 9; index++) {
            if (this.board[index] === null) empty.push(index);
        }
        if (empty.length === 0) return -1;
        return empty[Math.floor(Math.random() * empty.length)];
    }

    aiHard() {
        const simState = {
            board: this.board.map(cell => cell ? { ...cell } : null),
            history: {
                X: [...this.moveHistory.X],
                O: [...this.moveHistory.O]
            },
            currentPlayer: 'O',
            globalOrder: this.globalOrder
        };

        let bestScore = -Infinity;
        let bestMove = -1;
        const empty = this.getEmptyCells(simState.board);

        for (const pos of empty) {
            const newState = this.simulateMove(simState, pos);
            const score = this.minimax(newState, 12, false, -Infinity, Infinity);
            console.log(pos, score);
            if (score > bestScore) {
                bestScore = score;
                bestMove = pos;
            }
        }

        return bestMove;
    }

    simulateMove(state, pos) {
        const newBoard = state.board.map(cell => cell ? { ...cell } : null);
        const newHistory = {
            X: [...state.history.X],
            O: [...state.history.O]
        };
        const player = state.currentPlayer;
        const history = newHistory[player];
        const newOrder = state.globalOrder + 1;

        if (history.length >= 3) {
            const removePos = history.shift();
            newBoard[removePos] = null;
        }

        newBoard[pos] = { player: player, order: newOrder };
        history.push(pos);

        return {
            board: newBoard,
            history: newHistory,
            currentPlayer: player === 'X' ? 'O' : 'X',
            globalOrder: newOrder
        };
    }

    getEmptyCells(board) {
        const empty = [];
        for (let index = 0; index < 9; index++) {
            if (board[index] === null) empty.push(index);
        }
        return empty;
    }

    minimax(state, depth, isMaximizing, alpha, beta) {
        const aiPlayer = 'O';
        const humanPlayer = 'X';

        if (this.checkWinBoard(state.board, aiPlayer)) return 100 + depth;
        if (this.checkWinBoard(state.board, humanPlayer)) return -100 - depth;
        if (depth === 0) return this.evaluateBoard(state);

        const empty = this.getEmptyCells(state.board);
        if (empty.length === 0) return 0;

        if (isMaximizing) {
            let maxEval = -Infinity;
            for (const pos of empty) {
                const newState = this.simulateMove(state, pos);
                const evalScore = this.minimax(newState, depth - 1, false, alpha, beta);
                maxEval = Math.max(maxEval, evalScore);
                alpha = Math.max(alpha, evalScore);
                if (beta <= alpha) break;
            }
            return maxEval;
        }

        let minEval = Infinity;
        for (const pos of empty) {
            const newState = this.simulateMove(state, pos);
            const evalScore = this.minimax(newState, depth - 1, true, alpha, beta);
            minEval = Math.min(minEval, evalScore);
            beta = Math.min(beta, evalScore);
            if (beta <= alpha) break;
        }
        return minEval;
    }

    evaluateBoard(state) {
        let score = 0;
        const board = state.board;

        for (const line of this.winLines) {
            const cells = line.map(index => board[index]);
            const aiCount = cells.filter(cell => cell && cell.player === 'O').length;
            const humanCount = cells.filter(cell => cell && cell.player === 'X').length;
            const emptyCount = cells.filter(cell => cell === null).length;

            if (aiCount === 3) score += 100;
            else if (humanCount === 3) score -= 100;
            else if (aiCount === 2 && emptyCount >= 1 && humanCount === 0) score += 15;
            else if (humanCount === 2 && emptyCount >= 1 && aiCount === 0) score -= 15;
            else if (aiCount === 1 && emptyCount >= 2 && humanCount === 0) score += 3;
            else if (humanCount === 1 && emptyCount >= 2 && aiCount === 0) score -= 3;
        }

        if (board[4] && board[4].player === 'O') score += 4;
        if (board[4] && board[4].player === 'X') score -= 4;

        for (const corner of [0, 2, 6, 8]) {
            if (board[corner] && board[corner].player === 'O') score += 2;
            if (board[corner] && board[corner].player === 'X') score -= 2;
        }

        const aiHist = state.history.O;
        const humanHist = state.history.X;

        if (aiHist.length >= 3) {
            const oldestPos = aiHist[0];
            for (const line of this.winLines) {
                if (line.includes(oldestPos)) {
                    const cells = line.map(index => board[index]);
                    const aiInLine = cells.filter(cell => cell && cell.player === 'O').length;
                    if (aiInLine === 2) score -= 5;
                }
            }
        }

        if (humanHist.length >= 3) {
            const oldestPos = humanHist[0];
            for (const line of this.winLines) {
                if (line.includes(oldestPos)) {
                    const cells = line.map(index => board[index]);
                    const humanInLine = cells.filter(cell => cell && cell.player === 'X').length;
                    if (humanInLine === 2) score += 5;
                }
            }
        }

        return score;
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new TicTacToeGame();
});

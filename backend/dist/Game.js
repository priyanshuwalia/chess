"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Game = void 0;
const chess_js_1 = require("chess.js");
const messages_1 = require("./messages");
class Game {
    constructor(player1, player2) {
        this.player1 = player1;
        this.player2 = player2;
        this.player1Color = Math.random() > 0.5 ? "w" : "b";
        this.player2Color = this.player1Color === "w" ? "b" : "w";
        this.board = new chess_js_1.Chess();
        this.moves = [];
        this.startTime = new Date();
        this.player1.send(JSON.stringify({
            type: "COLOR_ASSIGNMENT",
            payload: { color: this.player1Color },
        }));
        this.player2.send(JSON.stringify({
            type: "COLOR_ASSIGNMENT",
            payload: { color: this.player2Color },
        }));
    }
    makeMove(socket, move) {
        if (socket !== this.player1 && socket !== this.player2) {
            return;
        }
        const currentTurn = this.board.turn();
        if ((currentTurn === "w" &&
            socket !== (this.player1Color === "w" ? this.player1 : this.player2)) ||
            (currentTurn === "b" &&
                socket !== (this.player1Color === "b" ? this.player1 : this.player2))) {
            return;
        }
        try {
            const result = this.board.move({
                from: move.from,
                to: move.to,
                promotion: move.promotion || "q",
            });
            if (result === null) {
                // Invalid move
                socket.send(JSON.stringify({
                    type: "INVALID_MOVE",
                    payload: { message: "Invalid move" },
                }));
                return;
            }
            // Record the move
            this.moves.push(result.san);
            // Broadcast the move to both players
            const moveMessage = JSON.stringify({
                type: messages_1.MOVE,
                payload: {
                    move: result,
                    board: this.board.fen(),
                    turn: this.board.turn(),
                    moves: this.moves,
                },
            });
            this.player1.send(moveMessage);
            this.player2.send(moveMessage);
            // Check if game is over
            if (this.board.isGameOver()) {
                let result;
                if (this.board.isCheckmate()) {
                    result = `checkmate_${this.board.turn() === "w" ? "black" : "white"}`;
                }
                else if (this.board.isDraw()) {
                    if (this.board.isStalemate()) {
                        result = "stalemate";
                    }
                    else if (this.board.isThreefoldRepetition()) {
                        result = "threefold_repetition";
                    }
                    else if (this.board.isInsufficientMaterial()) {
                        result = "insufficient_material";
                    }
                    else {
                        result = "draw";
                    }
                }
                else if (this.board.isDraw()) {
                    result = "draw";
                }
                const gameOverMessage = JSON.stringify({
                    type: messages_1.GAME_OVER,
                    payload: {
                        result,
                        winner: this.board.turn() === "w" ? "black" : "white",
                        board: this.board.fen(),
                        moves: this.moves,
                    },
                });
                this.player1.send(gameOverMessage);
                this.player2.send(gameOverMessage);
            }
        }
        catch (e) {
            socket.send(JSON.stringify({
                type: messages_1.ERROR,
                payload: { message: "Error processing move" },
            }));
        }
    }
    getGameState() {
        return {
            board: this.board.fen(),
            turn: this.board.turn(),
            moves: this.moves,
            isGameOver: this.board.isGameOver(),
            inCheck: this.board.inCheck(),
            inCheckmate: this.board.isCheckmate(),
            inDraw: this.board.isDraw(),
            inStalemate: this.board.isStalemate(),
            inThreefoldRepetition: this.board.isThreefoldRepetition(),
            insufficientMaterial: this.board.isInsufficientMaterial(),
        };
    }
    // Method to resign the game
    resign(socket) {
        const resigningColor = socket === this.player1 ? this.player1Color : this.player2Color;
        const winner = resigningColor === "w" ? "black" : "white";
        const gameOverMessage = JSON.stringify({
            type: messages_1.GAME_OVER,
            payload: {
                result: `resignation_${resigningColor}`,
                winner,
                board: this.board.fen(),
                moves: this.moves,
            },
        });
        this.player1.send(gameOverMessage);
        this.player2.send(gameOverMessage);
    }
}
exports.Game = Game;

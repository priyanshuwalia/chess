"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameManager = void 0;
const messages_1 = require("./messages");
const Game_1 = require("./Game");
class GameManager {
    constructor() {
        this.games = [];
        this.pendingUser = null;
        this.users = [];
    }
    addUser(socket) {
        this.users.push(socket);
        this.addhandler(socket);
    }
    removeUser(socket) {
        this.users = this.users.filter((user) => user !== socket);
        if (this.pendingUser === socket) {
            this.pendingUser = null;
        }
        this.games = this.games.filter((game) => {
            if (game.player1 === socket || game.player2 === socket) {
                const otherPlayer = game.player1 === socket ? game.player2 : game.player1;
                otherPlayer.send(JSON.stringify({ type: messages_1.OPPONENT_DISCONNECTED }));
                return false;
            }
            return true;
        });
    }
    handleMessages() { }
    addhandler(socket) {
        socket.on("message", (data) => {
            console.log(data);
            const message = JSON.parse(data.toString());
            if (message.type === messages_1.INIT_GAME) {
                console.log(message);
                if (this.pendingUser) {
                    //start a game
                    const game = new Game_1.Game(this.pendingUser, socket);
                    this.games.push(game);
                    this.pendingUser = null;
                }
                else {
                    this.pendingUser = socket;
                    socket.send(JSON.stringify({ message: "Finding another player for you." }));
                }
            }
            if (message.type == messages_1.MOVE) {
                const game = this.games.find((game) => game.player1 === socket || game.player2 === socket);
                if (game) {
                    game.makeMove(socket, message.move);
                }
            }
        });
    }
}
exports.GameManager = GameManager;

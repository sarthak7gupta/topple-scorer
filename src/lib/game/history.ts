import { gameReducer, type GameAction } from "./gameState";
import type { Game } from "../types/game";

export interface HistoryState {
    game: Game | null;
    history: Game[];
    historyIndex: number;
    freshMove: boolean;
}

export const emptyHistory: HistoryState = { game: null, history: [], historyIndex: -1, freshMove: false };

export function historyReducer(
    state: HistoryState,
    action: GameAction | { type: "UNDO" } | { type: "REDO" }
): HistoryState {
    if (action.type === "UNDO" || action.type === "REDO") {
        const historyIndex = state.historyIndex + (action.type === "UNDO" ? -1 : 1);
        const game = state.history[historyIndex];
        return game ? { ...state, game, historyIndex, freshMove: false } : state;
    }
    const game = gameReducer(state.game, action);
    if (game === state.game) return state;
    if (!game || game.status !== "playing") return { ...emptyHistory, game };

    // The game reducer returns immutable snapshots. Only a roll or placement
    // extends this round's timeline. Setup, load and turn order establish a baseline.
    const extendsRound = action.type === "ROLL_DICE" || action.type === "PLACE_PIECE";
    const history = extendsRound ? state.history.slice(0, state.historyIndex + 1).slice(-49) : [];
    history.push(game);
    return { game, history, historyIndex: history.length - 1, freshMove: action.type === "PLACE_PIECE" };
}

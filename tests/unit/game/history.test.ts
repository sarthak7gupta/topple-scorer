import { afterEach, expect, it, vi } from "vitest";
import { emptyHistory, historyReducer, type HistoryState } from "../../../src/lib/game/history";
import { loadGame, saveGame } from "../../../src/lib/utils/storage";
import type { GameConfig } from "../../../src/lib/types/game";

const config: GameConfig = {
    playerCount: 2,
    victoryPoints: 10000,
    players: [
        { name: "A", color: "pink", color2: "orange", order: 0 },
        { name: "B", color: "yellow", color2: "purple", order: 1 },
    ],
};
function opening() {
    const setup = historyReducer(emptyHistory, { type: "SETUP_GAME", payload: config });
    return historyReducer(setup, {
        type: "INITIAL_DICE_ROLL",
        payload: { rolls: [{ playerId: "player-1", roll: 6 }] },
    });
}
function roll(state: HistoryState) {
    const game = state.game!;
    return historyReducer(state, {
        type: "ROLL_DICE",
        payload: { value: 6, playerId: game.players[game.currentPlayerIndex].id },
    });
}
function place(state: HistoryState, col = 0, secondary = true) {
    const game = state.game!;
    const p = game.players[game.currentPlayerIndex];
    return historyReducer(state, {
        type: "PLACE_PIECE",
        payload: { playerId: p.id, position: { row: 0, col }, color: secondary ? p.color2 : p.color },
    });
}
afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
});

it("keeps same-millisecond actions, trims redo branches and never undoes turn order", () => {
    vi.useFakeTimers();
    const start = opening();
    expect(historyReducer(start, { type: "UNDO" })).toBe(start);
    const rolled = roll(start);
    const moved = place(rolled);
    expect(moved.freshMove).toBe(true);
    const back = historyReducer(moved, { type: "UNDO" });
    expect(back.game).toEqual(rolled.game);
    expect(back.game!.board.cells[0][0].stack).toHaveLength(0);
    const redo = historyReducer(back, { type: "REDO" });
    expect(redo.game).toEqual(moved.game);
    expect(redo.freshMove).toBe(false);
    const branch = place(back, 1);
    expect(historyReducer(branch, { type: "REDO" })).toBe(branch);
    expect(branch.game!.board.cells[0][1].stack).toHaveLength(1);
});
it("keeps history inside the current round and assigns topple points to the colors used", () => {
    const state = place(roll(place(roll(opening()))));
    const ended = historyReducer(state, { type: "TOGGLE_TOPPLE", payload: { playerId: "player-1" } });
    expect(ended.game!.players[0].scoreByColor).toMatchObject({ orange: -10, pink: 0 });
    expect(ended.game!.players[1].scoreByColor).toMatchObject({ purple: 3, yellow: 0 });
    const round = historyReducer(ended, { type: "START_NEW_ROUND" });
    expect(round.game!.roundNumber).toBe(2);
    expect(historyReducer(round, { type: "UNDO" })).toBe(round);
    expect(historyReducer(roll(round), { type: "UNDO" }).game).toEqual(round.game);
});
it("caps history at 50 and applies the final piece penalty only once", () => {
    let state = opening();
    for (let i = 0; i < 48; i++) {
        state = place(roll(state), i % 5, i < 24);
        if (i === 30) expect(state.history).toHaveLength(50);
    }
    expect(state.game!.status).toBe("roundEnd");
    expect(state.game!.log.filter((e) => e.reason === "last_piece_penalty")).toMatchObject([
        { points: -3, playerId: "player-2" },
    ]);
});
it("restores a valid save and ignores incomplete or malformed state", () => {
    const game = place(roll(opening())).game!;
    saveGame(game);
    expect(loadGame()).toEqual({ ...game, mode: "digital" });
    for (const patch of [
        { players: [] },
        { currentPlayerIndex: 8 },
        { board: {} },
        { board: { cells: [[]] } },
        { diceRoll: 7 },
    ]) {
        localStorage.setItem("topple-game-state", JSON.stringify({ ...game, ...patch }));
        expect(loadGame()).toBeNull();
    }
});

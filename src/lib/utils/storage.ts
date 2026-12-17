import { validateGameConfig } from "../game/validation";
import { getLevelLayout } from "../game/board";
import type { Game, GameConfig } from "../types/game";

function validSave(game: Game): boolean {
    if (
        !game ||
        !Array.isArray(game.players) ||
        !validateGameConfig({
            players: game.players,
            playerCount: game.players.length,
            victoryPoints: game.victoryPoints,
        }).valid
    )
        return false;
    if (
        !["playing", "gameEnd", "roundEnd"].includes(game.status) ||
        typeof game.id !== "string" ||
        !Number.isInteger(game.roundNumber) ||
        game.roundNumber < 1 ||
        !Number.isInteger(game.currentPlayerIndex) ||
        !game.players[game.currentPlayerIndex] ||
        (game.diceRoll !== undefined && ![1, 2, 3, 4, 5, 6].includes(game.diceRoll))
    )
        return false;
    const ids = new Set(game.players.map((p) => p.id));
    if (
        ids.size !== game.players.length ||
        !game.players.every(
            (p) =>
                typeof p.id === "string" &&
                Number.isFinite(p.score) &&
                Number.isInteger(p.piecesRemaining) &&
                p.piecesRemaining >= 0
        )
    )
        return false;

    const cells = game.board?.cells;
    const levels = getLevelLayout();
    return (
        Array.isArray(cells) &&
        cells.length === 5 &&
        cells.every(
            (row, i) =>
                Array.isArray(row) &&
                row.length === 5 &&
                row.every(
                    (cell, j) =>
                        cell?.row === i &&
                        cell.col === j &&
                        cell.level === levels[i][j] &&
                        Array.isArray(cell.stack) &&
                        cell.stack.every(
                            (piece) =>
                                piece &&
                                ids.has(piece.playerId) &&
                                ["pink", "yellow", "orange", "purple"].includes(piece.color)
                        )
                )
        )
    );
}

const STORAGE_KEY = "topple-game-state";
const CONFIG_STORAGE_KEY = "topple-game-config";

/**
 * Saves game state to localStorage
 */
export function saveGame(game: Game): void {
    try {
        const serialized = JSON.stringify(game, (_key, value) => {
            // Convert Date objects to ISO strings for serialization
            if (value instanceof Date) {
                return value.toISOString();
            }
            return value;
        });
        localStorage.setItem(STORAGE_KEY, serialized);
    } catch (error) {
        console.error("Failed to save game state:", error);
    }
}

/**
 * Loads game state from localStorage
 */
export function loadGame(): Game | null {
    try {
        const serialized = localStorage.getItem(STORAGE_KEY);
        if (!serialized) {
            return null;
        }
        const parsed = JSON.parse(serialized);
        if (!validSave(parsed)) return null;
        parsed.board.levelLayout = getLevelLayout();
        // Keep earlier totals and history, resume retired modes with board scoring.
        if (parsed.mode !== "physical") parsed.mode = "digital";
        // Restore Date objects from ISO strings
        if (parsed.createdAt) parsed.createdAt = new Date(parsed.createdAt);
        if (parsed.updatedAt) parsed.updatedAt = new Date(parsed.updatedAt);

        // Initialize log if missing (for older saved games)
        if (!parsed.log || !Array.isArray(parsed.log)) {
            parsed.log = [];
        } else {
            // Restore Date objects in log entries
            parsed.log = parsed.log
                .filter(
                    (entry: Game["log"][number]) =>
                        entry &&
                        typeof entry.message === "string" &&
                        typeof entry.type === "string" &&
                        (entry.playerName === undefined || typeof entry.playerName === "string") &&
                        (entry.points === undefined || Number.isFinite(entry.points)) &&
                        Number.isSafeInteger(entry.roundNumber) &&
                        (!entry.lineIds ||
                            (Array.isArray(entry.lineIds) && entry.lineIds.every((id) => typeof id === "string"))) &&
                        (!entry.winnerNames ||
                            (Array.isArray(entry.winnerNames) &&
                                entry.winnerNames.every((name) => typeof name === "string"))) &&
                        (!entry.position || !!parsed.board.cells[entry.position.row]?.[entry.position.col])
                )
                .map((entry: Game["log"][number]) => ({
                    ...entry,
                    timestamp: entry.timestamp ? new Date(entry.timestamp) : new Date(),
                }));
        }

        // Restore dates in board cells (pieces)
        for (const row of parsed.board.cells) {
            for (const cell of row) {
                for (const piece of cell.stack) {
                    if (piece.placedAt) piece.placedAt = new Date(piece.placedAt);
                }
            }
        }
        return parsed as Game;
    } catch (error) {
        console.error("Failed to load game state:", error);
        return null;
    }
}

/**
 * Clears game state from localStorage
 */
export function clearGame(): void {
    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
        console.error("Failed to clear game state:", error);
    }
}

/**
 * Saves game configuration (player names, colors, order, victory points) to localStorage
 */
export function saveGameConfig(config: GameConfig): void {
    try {
        const serialized = JSON.stringify(config);
        localStorage.setItem(CONFIG_STORAGE_KEY, serialized);
        // Dispatch event to notify components of config change
        globalThis.dispatchEvent(new Event("gameConfigChanged"));
    } catch (error) {
        console.error("Failed to save game config:", error);
    }
}

/**
 * Loads game configuration from localStorage
 */
export function loadGameConfig(): GameConfig | null {
    try {
        const serialized = localStorage.getItem(CONFIG_STORAGE_KEY);
        if (!serialized) {
            return null;
        }
        const config = JSON.parse(serialized) as GameConfig;
        if (!Array.isArray(config?.players) || !validateGameConfig(config).valid) return null;
        if (config.mode !== "physical") config.mode = "digital";
        return config;
    } catch (error) {
        console.error("Failed to load game config:", error);
        return null;
    }
}

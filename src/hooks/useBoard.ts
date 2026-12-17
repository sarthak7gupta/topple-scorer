import { useMemo } from "react";
import { getValidCells } from "../lib/game/board";
import type { Position } from "../lib/types/board";
import { useGameState } from "./useGameState";

/**
 * Custom hook for board operations
 */
export function useBoard() {
    const { game } = useGameState();
    const validCells = useMemo(() => {
        if (!game?.diceRoll || !game.board) {
            return [];
        }
        return getValidCells(game.diceRoll, game.board);
    }, [game]);

    const isValidCell = (position: Position): boolean => {
        return validCells.some((cell) => cell.row === position.row && cell.col === position.col);
    };

    return {
        board: game?.board,
        validCells,
        isValidCell,
        diceRoll: game?.diceRoll,
    };
}

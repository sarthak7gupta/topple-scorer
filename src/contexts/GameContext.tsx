import React, { createContext, useReducer, useEffect, ReactNode, useMemo, useCallback } from "react";
import { emptyHistory, historyReducer, type HistoryState } from "../lib/game/history";
import type { GameAction } from "../lib/game/gameState";
import type { Game, GameConfig } from "../lib/types/game";
import type { Position } from "../lib/types/board";
import type { PlayerColor } from "../lib/types/player";
import { clearGame, saveGame, loadGame } from "../lib/utils/storage";

interface GameState extends HistoryState {
    isLoading: boolean;
}

interface GameContextValue {
    state: GameState;
    dispatch: React.Dispatch<GameAction>;
    // Convenience methods
    setupGame: (config: GameConfig) => void;
    rollDice: () => void;
    placePiece: (position: Position, color?: PlayerColor) => void;
    triggerTopple: (playerId: string) => void;
    endRound: () => void;
    startNewRound: () => void;
    resetGame: () => void;
    loadGame: (game: Game) => void;
    undo: () => void;
    canUndo: boolean;
    redo: () => void;
    canRedo: boolean;
    // 2-player mode color selection
    selectedColor: PlayerColor | null;
    setSelectedColor: (color: PlayerColor | null) => void;
}

export const GameContext = createContext<GameContextValue | undefined>(undefined);

export function GameProvider({ children }: Readonly<{ children: ReactNode }>) {
    const [{ game, history, historyIndex, freshMove }, dispatch] = useReducer(historyReducer, emptyHistory);
    const [isLoading, setIsLoading] = React.useState(true);
    const [selectedColor, setSelectedColor] = React.useState<PlayerColor | null>(null);

    // Reset selected color when player changes or game resets
    React.useEffect(() => {
        if (!game) {
            setSelectedColor(null);
            return;
        }

        const currentPlayer = game.players[game.currentPlayerIndex];
        if (currentPlayer) {
            // If no color selected or selected color is not available for current player, set default
            // Only reset if the color is invalid for the current player
            setSelectedColor((prevColor) => {
                if (currentPlayer.color2 && currentPlayer.piecesRemainingByColor) {
                    const counts = currentPlayer.piecesRemainingByColor;
                    if (!counts[currentPlayer.color2]) return currentPlayer.color;
                    if (!counts[currentPlayer.color]) return currentPlayer.color2;
                }
                if (!prevColor) {
                    // In 2-player mode, default to 2nd color, otherwise use primary color
                    return currentPlayer.color2 || currentPlayer.color;
                }
                // If in 2-player mode, validate the color is one of the player's colors
                if (currentPlayer.color2 && prevColor !== currentPlayer.color && prevColor !== currentPlayer.color2) {
                    // Default to 2nd color in 2-player mode
                    return currentPlayer.color2;
                }
                // Keep the previous color if it's still valid
                return prevColor;
            });
        }
    }, [game, game?.currentPlayerIndex]);

    // Load game from localStorage on mount
    useEffect(() => {
        const savedGame = loadGame();
        if (savedGame) {
            dispatch({ type: "LOAD_GAME", payload: savedGame });
        }
        setIsLoading(false);
    }, []);

    // Save game to localStorage whenever it changes
    useEffect(() => {
        if (game) {
            saveGame(game);
        }
    }, [game]);

    const setupGame = useCallback(
        (config: GameConfig) => {
            dispatch({ type: "SETUP_GAME", payload: config });
        },
        [dispatch]
    );

    const rollDice = useCallback(() => {
        if (game?.status !== "playing") {
            console.warn("Cannot roll dice: game not ready", {
                hasGame: !!game,
                status: game?.status,
            });
            return;
        }
        const currentPlayer = game.players[game.currentPlayerIndex];
        if (!currentPlayer) {
            console.warn("Cannot roll dice: no current player", {
                currentPlayerIndex: game.currentPlayerIndex,
                players: game.players.map((p) => ({
                    name: p.name,
                    isActive: p.isActive,
                })),
            });
            return;
        }
        // Allow dispatch even if player appears inactive - reducer will handle activation
        // This fixes issues after round transitions where activation might not be synced
        dispatch({
            type: "ROLL_DICE",
            payload: { playerId: currentPlayer.id },
        });
    }, [game, dispatch]);

    const placePiece = useCallback(
        (position: Position, color?: PlayerColor) => {
            if (!game?.players[game.currentPlayerIndex]) return;
            dispatch({
                type: "PLACE_PIECE",
                payload: {
                    position,
                    playerId: game.players[game.currentPlayerIndex].id,
                    color,
                },
            });
        },
        [game, dispatch]
    );

    const triggerTopple = useCallback(
        (playerId: string) => {
            dispatch({ type: "TOGGLE_TOPPLE", payload: { playerId } });
        },
        [dispatch]
    );

    const endRound = useCallback(() => {
        dispatch({ type: "END_ROUND" });
    }, [dispatch]);

    const startNewRound = useCallback(() => {
        dispatch({ type: "START_NEW_ROUND" });
    }, [dispatch]);

    const resetGame = useCallback(() => {
        clearGame();
        dispatch({ type: "RESET_GAME" });
    }, [dispatch]);

    const loadGameState = useCallback((payload: Game) => dispatch({ type: "LOAD_GAME", payload }), []);
    const undo = useCallback(() => dispatch({ type: "UNDO" }), []);
    const redo = useCallback(() => dispatch({ type: "REDO" }), []);
    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;

    const value: GameContextValue = useMemo(
        () => ({
            state: { game, isLoading, history, historyIndex, freshMove },
            dispatch,
            setupGame,
            rollDice,
            placePiece,
            triggerTopple,
            endRound,
            startNewRound,
            resetGame,
            loadGame: loadGameState,
            undo,
            canUndo,
            redo,
            canRedo,
            selectedColor,
            setSelectedColor,
        }),
        [
            game,
            isLoading,
            history,
            historyIndex,
            freshMove,
            dispatch,
            setupGame,
            rollDice,
            placePiece,
            triggerTopple,
            endRound,
            startNewRound,
            resetGame,
            loadGameState,
            undo,
            canUndo,
            redo,
            canRedo,
            selectedColor,
            setSelectedColor,
        ]
    );

    return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

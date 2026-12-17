import type { Game } from "../types/game";
import type { Player } from "../types/player";
import { createEmptyBoard } from "./board";

/**
 * Checks if the game should end
 */
export function checkGameEnd(game: Game): boolean {
    // Game ends when:
    // 1. Round has ended (topple occurred OR all pieces played)
    // 2. At least one player has reached victory points
    if (game.status !== "roundEnd") {
        return false;
    }

    const hasWinner = game.players.some((p) => p.score >= game.victoryPoints);
    return hasWinner;
}

export function determineWinners(game: Game): Player[] {
    if (game.status !== "gameEnd") return [];
    const high = Math.max(...game.players.map((p) => p.score));
    return high >= game.victoryPoints ? game.players.filter((p) => p.score === high) : [];
}

/** Only a sole leader has an individual win. */
export function determineWinner(game: Game): Player | null {
    const winners = determineWinners(game);
    return winners.length === 1 ? winners[0] : null;
}

/**
 * Ends a round
 */
export function endRound(game: Game): Game {
    // Check if game should end
    if (checkGameEnd(game)) {
        const winners = determineWinners({
            ...game,
            status: "gameEnd",
        });

        const winner = winners.length === 1 ? winners[0] : undefined;
        // Build game end message
        let gameEndMessage: string;
        if (winner) {
            const multipleWinners = game.players.filter((p) => p.score >= game.victoryPoints).length > 1;
            const winnerSuffix = multipleWinners ? " (highest score among players who reached victory points)" : "";
            gameEndMessage = `Game ended! ${winner.name} won with ${winner.score} points${winnerSuffix}`;
        } else {
            gameEndMessage = `Game ended! ${winners.map((p) => p.name).join(", ")} tied with ${winners[0].score} points`;
        }

        const gameEndLog = {
            id: `game-end-${Date.now()}`,
            type: "game_end" as const,
            message: gameEndMessage,
            winningScore: winners[0].score,
            winnerNames: winners.map((player) => player.name),
            playerId: winner?.id,
            playerName: winner?.name,
            timestamp: new Date(),
            roundNumber: game.roundNumber,
        };

        return {
            ...game,
            status: "gameEnd",
            log: [...game.log, gameEndLog],
            updatedAt: new Date(),
        };
    }

    // Add round end log entry when round ends
    // Use a timestamp that's guaranteed to be after any logs added in the same action
    // (e.g., topple logs) by adding 1ms to ensure correct chronological order
    const roundEndTimestamp = new Date(Date.now() + 1);
    const roundEndLog = {
        id: `round-${game.roundNumber}-end-${Date.now()}`,
        type: "round_end" as const,
        toppleOccurred: game.toppleOccurred,
        message: `Round ${game.roundNumber} ended${
            game.toppleOccurred ? " (topple occurred)" : " (all pieces played)"
        }`,
        timestamp: roundEndTimestamp,
        roundNumber: game.roundNumber,
    };

    return {
        ...game,
        status: "roundEnd",
        log: [...game.log, roundEndLog],
        updatedAt: new Date(),
    };
}

/**
 * Starts a new round
 */
export function startNewRound(game: Game): Game {
    if (game.status !== "roundEnd") {
        return game;
    }

    // Always clear the board for the new round
    const newBoard = createEmptyBoard();

    // Reset pieces and active status
    const newPlayers = game.players.map((p, i) => {
        // Reset pieces remaining
        let piecesRemainingByColor = p.piecesRemainingByColor;
        if (p.color2 && piecesRemainingByColor) {
            // Reset per-color counts in 2-player mode
            piecesRemainingByColor = {
                pink: p.color === "pink" || p.color2 === "pink" ? 12 : 0,
                yellow: p.color === "yellow" || p.color2 === "yellow" ? 12 : 0,
                orange: p.color === "orange" || p.color2 === "orange" ? 12 : 0,
                purple: p.color === "purple" || p.color2 === "purple" ? 12 : 0,
            };
        }

        return {
            ...p,
            piecesRemaining: p.color2 ? 24 : 12,
            piecesRemainingByColor,
            isActive: i === 0, // Set first player as active
        };
    });

    const newRoundNumber = game.roundNumber + 1;

    // Add round start log entry (round end log was already added in endRound)
    const roundStartLog = {
        id: `round-${newRoundNumber}-start-${Date.now()}`,
        type: "round_start" as const,
        message: `Round ${newRoundNumber} started`,
        timestamp: new Date(),
        roundNumber: newRoundNumber,
    };

    return {
        ...game,
        board: newBoard,
        players: newPlayers,
        roundNumber: newRoundNumber,
        currentPlayerIndex: 0,
        diceRoll: undefined,
        toppleOccurred: false,
        topplePlayerId: undefined,
        diceRolledInRound: false, // Reset for new round
        log: [...game.log, roundStartLog],
        status: "playing",
        updatedAt: new Date(),
    };
}

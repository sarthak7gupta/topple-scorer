import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnalyticsDashboard } from "../../src/components/analytics/AnalyticsDashboard";
import { GameLog } from "../../src/components/game/GameLog";
import i18n from "../../src/i18n/config";
import { formatLogEntry, loggedDiceRoll } from "../../src/i18n/logs";
import { gameReducer } from "../../src/lib/game/gameState";
import { endRound } from "../../src/lib/game/round";
import type { GameLogEntry } from "../../src/lib/types/game";

vi.mock("../../src/hooks/useGameState", () => ({ useGameState: () => ({ game }) }));

const initial = gameReducer(null, {
    type: "SETUP_GAME",
    payload: {
        playerCount: 2,
        players: [
            { name: "Ana", color: "pink", order: 0 },
            { name: "Leo", color: "yellow", order: 1 },
        ],
        victoryPoints: 20,
    },
})!;
const game = gameReducer(initial, {
    type: "ROLL_DICE",
    payload: { playerId: initial.players[0].id, value: 4 },
})!;
const roll = game.log[1];

describe("translated logs", () => {
    it("stores dice values and formats the same saved event in each language", () => {
        expect(roll.diceRoll).toBe(4);
        expect(formatLogEntry(roll, "en")).toBe("Ana rolled a 4");
        expect(formatLogEntry(roll, "fr-FR")).toBe("Ana a obtenu un 4");
        expect(formatLogEntry(roll, "de")).toBe("Ana hat eine 4 gewürfelt");
        expect(formatLogEntry(roll, "es")).toBe("Ana sacó un 4");
    });

    it("preserves line labels, stack height, and unrecognized legacy text", () => {
        const event: GameLogEntry = { ...roll, type: "score", points: 9, message: "Legacy score" };
        expect(formatLogEntry(event, "es")).toBe(event.message);
        expect(
            formatLogEntry(
                { ...event, reason: "row_completion", lineIds: ["horizontal-1", "vertical-4", "diagonal-2"] },
                "es"
            )
        ).toContain("fila B, columna 5, diagonal ↙");
        expect(formatLogEntry({ ...event, reason: "tall_stack", stackHeight: 5 }, "fr")).toBe(
            "Ana +9 · Pile de 5 pions"
        );
    });

    it("records every tied winner for translation without adding score events", () => {
        const ended = endRound({
            ...initial,
            status: "roundEnd",
            players: initial.players.map((player) => ({ ...player, score: 21 })),
        });
        const result = ended.log[ended.log.length - 1];
        expect(result.points).toBeUndefined();
        expect(formatLogEntry(result, "de")).toBe("Ana, Leo teilen sich den Sieg mit 21 Punkten");
    });

    it("counts structured and legacy rolls, excludes malformed rolls and includes the current round", async () => {
        await i18n.changeLanguage("es");
        game.players[0].score = 15;
        game.roundNumber = 2;
        const legacy = { ...roll, id: "legacy", diceRoll: undefined, message: "Ana rolled a 2 rolled a 4" };
        const invalid = { ...legacy, id: "invalid", message: "Ana rolled a 44" };
        expect(loggedDiceRoll(invalid)).toBeUndefined();
        game.log = [{ ...roll, message: "Ana rolled a 6" }, legacy, invalid];
        render(
            <>
                <GameLog />
                <AnalyticsDashboard />
            </>
        );
        expect(screen.getAllByText("Ana sacó un 4")).toHaveLength(2);
        expect(screen.getByText("Total: 2 lanzamientos")).toBeInTheDocument();
        expect(screen.getByLabelText("Lanzó 4: 2 veces (100,0%)")).toBeInTheDocument();
        expect(screen.getByText("7,5 promedio")).toBeInTheDocument();
    });
});

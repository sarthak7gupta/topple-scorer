import { useTranslation } from "react-i18next";
import { loggedDiceRoll } from "../../i18n/logs";
import { useGameState } from "../../hooks/useGameState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { useMemo } from "react";

interface DiceFrequency {
    playerId: string;
    playerName: string;
    frequencies: Record<number, number>;
    totalRolls: number;
}

export function AnalyticsDashboard() {
    const { t, i18n } = useTranslation();
    const decimal = new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const { game } = useGameState();

    const analytics = useMemo(() => {
        if (!game?.log) return null;

        // Calculate dice frequency per player
        const diceRolls = game.log.filter((entry) => entry.type === "dice_roll");
        const diceFrequency: Record<string, DiceFrequency> = Object.create(null);

        diceRolls.forEach((entry) => {
            const rollValue = loggedDiceRoll(entry);
            if (!entry.playerId || !rollValue) return;

            if (!diceFrequency[entry.playerId]) {
                diceFrequency[entry.playerId] = {
                    playerId: entry.playerId,
                    playerName:
                        entry.playerName ??
                        game.players.find((player) => player.id === entry.playerId)?.name ??
                        entry.playerId,
                    frequencies: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
                    totalRolls: 0,
                };
            }

            diceFrequency[entry.playerId].frequencies[rollValue]++;
            diceFrequency[entry.playerId].totalRolls++;
        });

        // Calculate average scores
        const averageScores = game.players.map((player) => ({
            playerId: player.id,
            playerName: player.name,
            averageScore: player.score / Math.max(1, game.roundNumber),
            totalScore: player.score,
        }));

        // Calculate placement statistics
        const placements = game.log.filter((entry) => entry.type === "placement");
        return {
            diceFrequency: Object.values(diceFrequency),
            averageScores,
            totalRounds: game.roundNumber,
            totalPlacements: placements.length,
        };
    }, [game]);

    if (!game || !analytics) {
        return null;
    }

    return (
        <Card role="region" aria-labelledby="analytics-title">
            <CardHeader>
                <CardTitle id="analytics-title">{t("analytics.title")}</CardTitle>
                <CardDescription id="analytics-description">{t("analytics.description")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Dice Frequency */}
                {analytics.diceFrequency.length > 0 && (
                    <section aria-labelledby="dice-frequency-heading">
                        <h3 className="font-semibold mb-3 text-base" id="dice-frequency-heading">
                            {t("analytics.diceFrequency")}
                        </h3>
                        <div className="space-y-4">
                            {analytics.diceFrequency.map((player) => (
                                <fieldset key={player.playerId} className="space-y-2" aria-label={player.playerName}>
                                    <div className="flex justify-between text-sm">
                                        <span className="font-medium">{player.playerName}</span>
                                        <span className="text-muted-foreground">
                                            {t("analytics.totalRolls", { count: player.totalRolls })}
                                        </span>
                                    </div>
                                    <ul className="grid grid-cols-6 gap-1" aria-label={t("analytics.diceFrequency")}>
                                        {[1, 2, 3, 4, 5, 6].map((value) => {
                                            const count = player.frequencies[value] || 0;
                                            const percentage =
                                                player.totalRolls > 0 ? (count / player.totalRolls) * 100 : 0;
                                            return (
                                                <li
                                                    key={value}
                                                    className="text-center"
                                                    aria-label={t("analytics.rolled", {
                                                        value,
                                                        count,
                                                        percentage: decimal.format(percentage),
                                                    })}
                                                >
                                                    <div className="text-sm font-semibold" aria-hidden="true">
                                                        {value}
                                                    </div>
                                                    <div className="text-sm text-muted-foreground" aria-hidden="true">
                                                        {count}
                                                    </div>
                                                    <progress
                                                        className="w-full h-2 mt-1 rounded-full bg-muted [appearance:none]"
                                                        value={percentage}
                                                        max={100}
                                                        aria-hidden="true"
                                                        style={{
                                                            accentColor: "hsl(var(--primary))",
                                                        }}
                                                    />
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </fieldset>
                            ))}
                        </div>
                    </section>
                )}

                {/* Average Scores */}
                <section aria-labelledby="avg-scores-heading">
                    <h3 className="font-semibold mb-3 text-base" id="avg-scores-heading">
                        {t("analytics.averageScore")}
                    </h3>
                    <ul className="space-y-2" aria-labelledby="avg-scores-heading">
                        {analytics.averageScores.map((player) => (
                            <li key={player.playerId} className="flex justify-between items-center">
                                <span className="text-sm">{player.playerName}</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-muted-foreground">
                                        {t("analytics.average", { average: decimal.format(player.averageScore) })}
                                    </span>
                                    <span className="text-sm font-semibold">
                                        {t("analytics.total", { total: player.totalScore })}
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Game Stats */}
                <section aria-labelledby="game-stats-heading">
                    <h3 className="font-semibold mb-3 text-base" id="game-stats-heading">
                        {t("analytics.gameStats")}
                    </h3>
                    <ul className="space-y-2 text-sm" aria-labelledby="game-stats-heading">
                        <li className="flex justify-between">
                            <span>{t("analytics.currentRound")}</span>
                            <span className="font-semibold">{analytics.totalRounds}</span>
                        </li>
                        <li className="flex justify-between">
                            <span>{t("analytics.totalPlacements")}</span>
                            <span className="font-semibold">{analytics.totalPlacements}</span>
                        </li>
                    </ul>
                </section>
            </CardContent>
        </Card>
    );
}

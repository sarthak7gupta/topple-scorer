import { determineWinners } from "../../lib/game/round";
import { useTranslation } from "react-i18next";
import { useGameState } from "../../hooks/useGameState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import type { PlayerColor } from "../../lib/types/player";

/** A small raised piece token in the player's color. */
function PieceChip({ color, label }: Readonly<{ color: PlayerColor; label?: string }>) {
    return (
        <span
            className="inline-block h-5 w-5 rounded-full"
            style={{
                background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--${color}-piece), white 45%), var(--${color}-piece) 60%)`,
                boxShadow: `0 3px 0 color-mix(in srgb, var(--${color}-piece), black 35%), 0 5px 6px -2px rgb(0 0 0 / 0.3)`,
            }}
            title={label}
            aria-label={label}
        />
    );
}

export function ScoreDisplay() {
    const { t } = useTranslation();
    const { game, currentPlayer } = useGameState();

    if (!game) {
        return null;
    }

    const winners = determineWinners(game);
    const sortedPlayers = [...game.players].sort((a, b) => b.score - a.score);

    return (
        <Card className="w-full mx-auto" role="region" aria-label={t("scoring.title")}>
            <CardHeader>
                <CardTitle>{t("scoring.scores")}</CardTitle>
                <CardDescription>{t("scoring.victoryPoints", { points: game.victoryPoints })}</CardDescription>
            </CardHeader>
            <CardContent>
                <ul className="space-y-3" aria-label={t("scoring.title")}>
                    {sortedPlayers.map((player) => {
                        const isCurrentPlayer = currentPlayer?.id === player.id;
                        const colorClass = isCurrentPlayer
                            ? "border-primary/50 bg-accent -translate-y-0.5 shadow-[0_5px_0_hsl(var(--primary)/0.35)]"
                            : "border-border bg-card shadow-[0_3px_0_hsl(var(--edge))]";
                        // Only show winner badge when game is actually over
                        const isWinner = winners.includes(player);

                        return (
                            <li
                                key={player.id}
                                className={`flex items-center justify-between rounded-2xl border p-4 transition-all duration-300 ${colorClass}`}
                                aria-label={`${player.name}: ${t("scoring.points", { points: player.score })}, ${t("scoring.piecesRemaining", { pieces: player.piecesRemaining })}${isCurrentPlayer ? t("scoring.currentPlayer") : ""}${isWinner ? t("scoring.winner") : ""}`}
                            >
                                <div className="flex items-center gap-3">
                                    {player.color2 ? (
                                        <div className="flex items-center gap-1">
                                            <PieceChip color={player.color} label={t(`setup.${player.color}`)} />
                                            <PieceChip color={player.color2} label={t(`setup.${player.color2}`)} />
                                        </div>
                                    ) : (
                                        <PieceChip color={player.color} />
                                    )}
                                    <div>
                                        <div className="font-display text-base font-semibold">
                                            {player.name}
                                            {isCurrentPlayer && (
                                                <Badge className="ml-1.5 px-2 py-0.5 text-xs">
                                                    {t("scoring.current")}
                                                </Badge>
                                            )}
                                            {isWinner && (
                                                <Badge className="ml-1.5 border-transparent bg-yellow-piece px-2 py-0.5 text-xs text-foreground">
                                                    {t("scoring.winnerBadge")}
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            {player.color2 && player.piecesRemainingByColor ? (
                                                <div className="space-y-1">
                                                    <div>
                                                        {t("scoring.piecesRemaining", {
                                                            pieces: player.piecesRemainingByColor[player.color] || 0,
                                                        })}{" "}
                                                        ({t(`setup.${player.color}`)})
                                                    </div>
                                                    <div>
                                                        {t("scoring.piecesRemaining", {
                                                            pieces: player.piecesRemainingByColor[player.color2] || 0,
                                                        })}{" "}
                                                        ({t(`setup.${player.color2}`)})
                                                    </div>
                                                </div>
                                            ) : (
                                                t("scoring.piecesRemaining", {
                                                    pieces: player.piecesRemaining,
                                                })
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    {player.color2 && player.scoreByColor ? (
                                        <div className="space-y-1">
                                            <div className="font-display text-2xl font-bold tabular-nums">
                                                {player.score}
                                            </div>
                                            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                {t("scoring.pointsLabel")}
                                            </div>
                                            <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                                                <div>
                                                    {t(`setup.${player.color}`)}:{" "}
                                                    {player.scoreByColor[player.color] || 0}
                                                </div>
                                                <div>
                                                    {t(`setup.${player.color2}`)}:{" "}
                                                    {player.scoreByColor[player.color2] || 0}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="font-display text-3xl font-bold tabular-nums">
                                                {player.score}
                                            </div>
                                            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                {t("scoring.pointsLabel")}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </CardContent>
        </Card>
    );
}

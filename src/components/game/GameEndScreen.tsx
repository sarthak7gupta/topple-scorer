import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Share2, Trophy } from "lucide-react";
import { useGameState } from "../../hooks/useGameState";
import { Button } from "../ui/button";
import { determineWinners } from "../../lib/game/round";
import type { Game } from "../../lib/types/game";
import { GameLog } from "./GameLog";

function records(game: Game) {
    const winners = determineWinners(game);
    return game.players.map((player) => {
        const normalized = player.name.trim().toLowerCase();
        const sharedName = game.players.filter((p) => p.name.trim().toLowerCase() === normalized).length > 1;
        const key = "topple:profile:" + JSON.stringify([normalized, sharedName ? player.color : null]);
        try {
            const previous = JSON.parse(localStorage.getItem(key) ?? '{"games":0,"wins":0}');
            if (previous.id === game.id) return previous;
            const next = {
                games: previous.games + 1,
                wins: previous.wins + Number(winners.includes(player)),
                id: game.id,
            };
            localStorage.setItem(key, JSON.stringify(next));
            return next;
        } catch {
            return null;
        }
    });
}

function highlights(game: Game) {
    const totals = game.players.map(() => 0);
    const rounds: number[][] = [];
    let best = 0,
        name = "",
        turn = 0,
        most = 0,
        recovery = 0,
        comeback = "";
    const falls = game.players.map(() => 0);
    let afterTopple = false;
    for (const entry of game.log) {
        const i = game.players.findIndex((p) => p.id === entry.playerId);
        if (entry.type === "placement" || entry.type === "topple") turn = 0;
        if (i >= 0 && entry.points) {
            totals[i] += entry.points;
            if (entry.type === "topple") most = Math.max(most, ++falls[i]);
            if (entry.type === "score" && !afterTopple) {
                turn += entry.points;
                if (turn > best) {
                    best = turn;
                    name = game.players[i].name;
                }
            }
        }
        afterTopple = entry.type === "topple";
        if (entry.type === "round_end" || entry.type === "game_end") rounds.push([...totals]);
    }
    for (const row of rounds)
        row.forEach((n, i) => {
            const gain = Math.max(...row) - n - (Math.max(...totals) - game.players[i].score);
            if (gain > recovery) {
                recovery = gain;
                comeback = game.players[i].name;
            }
        });
    return { rounds, best, name, most, fallen: game.players[falls.indexOf(most)]?.name, recovery, comeback };
}

async function share(game: Game) {
    const winners = determineWinners(game);
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 900;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff5df";
    ctx.fillRect(0, 0, 1000, 900);
    ctx.fillStyle = "#2346bd";
    ctx.font = "bold 76px Fredoka, sans-serif";
    ctx.fillText("Topple Scorer", 70, 115);
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("× " + game.roundNumber + "   •   🎯 " + game.victoryPoints, 70, 185);
    [...game.players]
        .sort((a, b) => b.score - a.score)
        .forEach((p, i) => {
            const y = 310 + i * 145;
            ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--" + p.color + "-piece");
            ctx.beginPath();
            ctx.arc(100, y, 32, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = "#221e31";
            ctx.font = "bold 52px Fredoka, sans-serif";
            ctx.fillText((winners.includes(p) ? "🏆 " : "") + p.name, 170, y + 17, 550);
            ctx.fillText(String(p.score), 780, y + 17, 160);
        });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
    if (!blob) return;
    const file = new File([blob], "topple.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
        try {
            await navigator.share({ files: [file] });
            return;
        } catch (error) {
            if (error instanceof Error && error.name === "AbortError") return;
        }
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function GameEndScreen() {
    const { game, resetGame, setupGame } = useGameState(),
        { t } = useTranslation();
    const [stats, setStats] = useState<ReturnType<typeof records>>([]);
    useEffect(() => {
        if (game?.status === "gameEnd") setStats(records(game));
    }, [game]);
    if (game?.status !== "gameEnd") return null;
    const winners = determineWinners(game);
    const ranking = [...game.players].sort((a, b) => b.score - a.score);
    const { rounds, best, name, most, fallen, recovery, comeback } = highlights(game);
    return (
        <main className="results panel">
            <Trophy className="mx-auto text-primary" size={42} />
            <h1>
                {winners.length > 1
                    ? t("new.tiedWinners", { names: winners.map((p) => p.name).join(", ") })
                    : t("gameEnd.winner", { name: ranking[0].name })}
            </h1>
            <div className="podium">
                {ranking.map((p, i) => (
                    <div key={p.id} style={{ order: [2, 1, 3, 4][i] }}>
                        <b>{p.name}</b>
                        <strong
                            style={{
                                backgroundColor: "var(--" + p.color + "-piece)",
                                height: 115 - ranking.findIndex((q) => q.score === p.score) * 20,
                            }}
                        >
                            {p.score}
                        </strong>
                    </div>
                ))}
            </div>
            <Button
                size="lg"
                onClick={() =>
                    setupGame({
                        players: game.players.map(({ name, color, color2, order }) => ({
                            name,
                            color,
                            color2,
                            order,
                        })),
                        playerCount: ranking.length,
                        victoryPoints: game.victoryPoints,
                        mode: game.mode,
                    })
                }
            >
                {t("new.again")}
            </Button>
            <Button variant="outline" onClick={() => void share(game)}>
                <Share2 />
                {t("new.share")}
            </Button>
            <button onClick={resetGame}>{t("gameEnd.startNewGame")}</button>
            <h2>{t("gameEnd.gameStatistics")}</h2>
            {best > 0 && (
                <p>
                    {t("new.best")} · {name} +{best}
                </p>
            )}
            {most > 0 && (
                <p>
                    {t("log.topple")} · {fallen} × {most}
                </p>
            )}
            {recovery > 0 && (
                <p>
                    {t("new.comeback")} · {comeback} +{recovery}
                </p>
            )}
            <table>
                <caption>{t("new.history")}</caption>
                <thead>
                    <tr>
                        <th>#</th>
                        {game.players.map((p) => (
                            <th key={p.id}>{p.name}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rounds.map((r, i) => (
                        <tr key={i}>
                            <th>{i + 1}</th>
                            {r.map((n, j) => (
                                <td key={j}>{n}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            <h2>
                {t("new.games")} · {t("new.wins")}
            </h2>
            {stats.map(
                (s, i) =>
                    s && (
                        <p key={i}>
                            {game.players[i].name} · {s.games} / {s.wins}
                        </p>
                    )
            )}
            <GameLog />
        </main>
    );
}

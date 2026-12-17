import { formatLogEntry } from "../../i18n/logs";
import { useTranslation } from "react-i18next";
import { useGameState } from "../../hooks/useGameState";
import { ScoreDisplay } from "./ScoreDisplay";
import { Button } from "../ui/button";
import { GameLog } from "./GameLog";
export function RoundEndScreen() {
    const { t, i18n } = useTranslation(),
        { game, startNewRound } = useGameState();
    if (game?.status !== "roundEnd") return null;
    return (
        <main className="results panel">
            <h1>
                {t("game.round", { number: game.roundNumber })} · {t("game.roundEnded")}
            </h1>
            {game.toppleOccurred && (
                <p className="tumble">
                    {game.log
                        .slice(-3, -1)
                        .map((e) => formatLogEntry(e, i18n.language))
                        .join(" · ")}
                </p>
            )}
            <Button size="lg" onClick={startNewRound}>
                {t("roundEnd.startNewRound")}
            </Button>
            <ScoreDisplay />
            <GameLog />
        </main>
    );
}

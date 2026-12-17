import { formatLogEntry } from "../../i18n/logs";
import { useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { History, Undo2, Redo2, Dices, Trophy, TriangleAlert } from "lucide-react";
import { useGameState } from "../../hooks/useGameState";
import { useSound } from "../../hooks/useSound";
import { Board } from "../board/Board";
import { GameMenu } from "./GameMenu";
import { HelpDialog } from "./HelpDialog";
import { GameLog } from "./GameLog";
import { ScoreDisplay } from "./ScoreDisplay";
import { AnalyticsDashboard } from "../analytics/AnalyticsDashboard";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "../ui/dialog";
import { rollDice, type DiceRoll } from "../../lib/utils/dice";
import type { Game } from "../../lib/types/game";
import { Dice3D } from "./Dice3D";

export function Table() {
    const {
        game,
        freshMove,
        currentPlayer: p,
        undo,
        redo,
        canUndo,
        canRedo,
        dispatch,
        triggerTopple,
        selectedColor,
        setSelectedColor,
    } = useGameState();
    const { t, i18n } = useTranslation(),
        { playSound } = useSound();

    const [toss, setToss] = useState<{ game: Game; value: DiceRoll } | null>(null);
    useEffect(() => {
        if (!toss) return;
        // Undo, reset or a round change cancels an unfinished toss.
        if (toss.game !== game || !p) {
            setToss(null);
            return;
        }
        const timer = setTimeout(() => {
            dispatch({ type: "ROLL_DICE", payload: { playerId: p.id, value: toss.value } });
            setToss(null);
        }, 900);
        return () => clearTimeout(timer);
    }, [toss, game, p, dispatch]);

    const [toppleOpen, openTopple] = useState(false);
    const [falling, setFalling] = useState<{ game: Game; playerId: string } | null>(null);
    const [cause, setCause] = useState(0);
    const [large, setLarge] = useState(false);
    const [awake, setAwake] = useState(false);
    const [buzz, setBuzz] = useState(false);
    const [notice, setNotice] = useState("");
    useEffect(() => {
        if (!awake) return;
        let lock: WakeLockSentinel | undefined,
            stopped = false;
        async function request() {
            if (document.hidden) return;
            try {
                lock = await navigator.wakeLock.request("screen");
                if (stopped) await lock.release();
            } catch {
                setAwake(false);
                setNotice(t("new.denied"));
            }
        }
        void request();
        document.addEventListener("visibilitychange", request);
        return () => {
            stopped = true;
            document.removeEventListener("visibilitychange", request);
            void lock?.release();
        };
    }, [awake, t]);
    useEffect(() => {
        if (!falling) return;
        if (game !== falling.game) {
            setFalling(null);
            return;
        }
        const timer = setTimeout(() => triggerTopple(falling.playerId), 480);
        return () => clearTimeout(timer);
    }, [falling, game, triggerTopple]);
    // A saved or previously rendered move must not replay when returning from home.
    const [initialGame] = useState(game);
    const showMove = freshMove && game !== initialGame;
    const log = game?.log;
    useEffect(() => {
        if (!log || !showMove) return;
        const last = log[log.length - 1];
        if (last?.type === "score") playSound("score");
        if (buzz && ["placement", "score"].includes(last?.type)) navigator.vibrate?.(35);
        // Changing preferences must not replay feedback.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [log, showMove]);
    if (!game || !p) return null;
    const roll = game.diceRoll,
        players = game.players;
    const last = game.log[game.log.length - 1];
    const feedback = [];
    if (last?.type === "score") {
        for (let i = game.log.length - 1; i >= 0; i--) {
            const event = game.log[i];
            if (event.type !== "score" || event.playerId !== last.playerId) break;
            feedback.unshift(formatLogEntry(event, i18n.language));
        }
    }
    const roundLog = game.log.filter((e) => e.roundNumber === game.roundNumber);
    const settings: [boolean, (enabled: boolean) => void, string][] = [[large, setLarge, "large"]];
    if (navigator.wakeLock) settings.push([awake, setAwake, "awake"]);
    if ("vibrate" in navigator) settings.push([buzz, setBuzz, "buzz"]);
    const bonus = players[(cause + players.length - 1) % players.length];
    return (
        <main
            data-falling={!!falling}
            className={"tabletop " + (large ? "large" : "")}
            style={{ "--turn": `var(--${p.color}-piece)` } as CSSProperties}
        >
            <header>
                <strong>Topple</strong>
                <small>{t("game.round", { number: game.roundNumber })}</small>
                <button onClick={undo} disabled={!canUndo} aria-label={t("common.undo")}>
                    <Undo2 />
                    <span>{t("common.undo")}</span>
                </button>
                <button onClick={redo} disabled={!canRedo} aria-label={t("common.redo")}>
                    <Redo2 />
                    <span>{t("common.redo")}</span>
                </button>
                <HelpDialog />
                <GameMenu>
                    {settings.map(([enabled, toggle, name]) => (
                        <label className="block" key={String(name)}>
                            <input type="checkbox" checked={enabled} onChange={(e) => toggle(e.target.checked)} />{" "}
                            {t("new." + name)}
                        </label>
                    ))}
                    {notice && <p role="status">{notice}</p>}
                </GameMenu>
            </header>
            <div className="strip" aria-label={t("scoring.title")}>
                {players.map((q) => (
                    <div
                        key={q.id}
                        aria-current={p === q}
                        style={{ "--piece": `var(--${q.color}-piece)` } as CSSProperties}
                    >
                        <b title={q.name}>
                            <i className="chip" />
                            {q.name}
                        </b>
                        <strong key={q.score}>{q.score}</strong>
                        <span className="roundDelta">
                            {t("game.round", { number: game.roundNumber })} ·{" "}
                            {roundLog.filter((e) => e.playerId === q.id).reduce((sum, e) => sum + (e.points ?? 0), 0)}{" "}
                            {t("scoring.pointsLabel")}
                        </span>
                        <small>
                            {q.piecesRemaining} {t("dice.piecesRemaining")}
                        </small>
                        <progress aria-label={q.name} max={game.victoryPoints} value={Math.max(0, q.score)} />
                    </div>
                ))}
            </div>
            <div className="playarea">
                <Board freshMove={showMove}>
                    {toss && (
                        <div className="turn-toss" aria-hidden="true">
                            <div className="toss-flight">
                                <Dice3D value={toss.value} size={76} isRolling={false} />
                            </div>
                        </div>
                    )}
                </Board>
                <aside className="turnRail">
                    <section className="controls panel">
                        <div className="flex items-center gap-2">
                            <h1 aria-live="polite">{t("dice.playerTurn", { playerName: p.name })}</h1>
                            <b className="flex items-center gap-1 ml-auto">
                                <Trophy size={18} />
                                {game.victoryPoints}
                            </b>
                        </div>
                        {p.color2 && (
                            <div className="choices">
                                {[p.color, p.color2].map((c) => (
                                    <button
                                        key={c}
                                        disabled={!p.piecesRemainingByColor?.[c]}
                                        aria-pressed={selectedColor === c}
                                        onClick={() => setSelectedColor(c)}
                                    >
                                        <i className="chip" style={{ backgroundColor: `var(--${c}-piece)` }} />
                                        {t("setup." + c)} · {p.piecesRemainingByColor?.[c]}
                                    </button>
                                ))}
                            </div>
                        )}
                        {roll ? (
                            <div className="rolled" role="status">
                                <Dice3D value={roll} size={34} isRolling={false} />
                                {roll === 6 ? t("dice.placeAnywhere") : t("dice.placeOnLevel", { level: roll })}
                            </div>
                        ) : game.mode === "physical" ? (
                            <div>
                                <p>{t("new.enter")}</p>
                                <div className="choices">
                                    {([1, 2, 3, 4, 5, 6] as const).map((value) => (
                                        <button
                                            key={value}
                                            onClick={() =>
                                                dispatch({ type: "ROLL_DICE", payload: { playerId: p.id, value } })
                                            }
                                        >
                                            {value}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <Button
                                size="lg"
                                id="app-roll"
                                disabled={!!toss || !!falling}
                                onClick={() => {
                                    playSound("dice");
                                    const value = rollDice();
                                    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
                                        dispatch({ type: "ROLL_DICE", payload: { playerId: p.id, value } });
                                    } else {
                                        setToss({ game, value });
                                    }
                                }}
                            >
                                <Dices />
                                {t(toss ? "dice.rolling" : "dice.rollDice")}
                            </Button>
                        )}
                        {showMove && last?.type === "score" && (
                            <p key={last.id} className="feedback" role="status">
                                {feedback.join(" · ")}
                            </p>
                        )}
                        <div className="tools">
                            <Dialog
                                open={toppleOpen && !falling}
                                onOpenChange={(open) => {
                                    openTopple(open);
                                    const previous =
                                        last?.type === "placement" || last?.type === "score"
                                            ? players.findIndex((q) => q.id === last.playerId)
                                            : -1;
                                    if (open)
                                        setCause(game.diceRoll || previous < 0 ? game.currentPlayerIndex : previous);
                                }}
                            >
                                <DialogTrigger disabled={!!toss}>
                                    <TriangleAlert size={18} />
                                    {t("log.topple")}
                                </DialogTrigger>
                                <DialogContent aria-describedby={undefined}>
                                    <DialogTitle>{t("topple.selectPlayer")}</DialogTitle>
                                    <select
                                        aria-label={t("topple.selectPlayer")}
                                        value={cause}
                                        className="p-3 rounded-xl"
                                        onChange={(e) => setCause(Number(e.target.value))}
                                    >
                                        {players.map((q, i) => (
                                            <option key={q.id} value={i}>
                                                {q.name}
                                            </option>
                                        ))}
                                    </select>
                                    <p>
                                        {players[cause].name} −10 · {bonus.name} +3
                                    </p>
                                    <Button
                                        variant="destructive"
                                        onClick={() => {
                                            playSound("topple");
                                            openTopple(false);
                                            setFalling({ game, playerId: players[cause].id });
                                        }}
                                    >
                                        {t("common.confirm")}
                                    </Button>
                                </DialogContent>
                            </Dialog>
                            <Dialog>
                                <DialogTrigger>
                                    <History size={18} />
                                    {t("log.title")}
                                </DialogTrigger>
                                <DialogContent className="max-h-[90dvh] overflow-y-auto" aria-describedby={undefined}>
                                    <DialogTitle>{t("log.title")}</DialogTitle>
                                    <GameLog />
                                    <ScoreDisplay />
                                    <AnalyticsDashboard />
                                </DialogContent>
                            </Dialog>
                        </div>
                    </section>
                    <section className="recent panel">
                        <h2>
                            <History size={19} />
                            {t("board.moves")}
                        </h2>
                        <ol>
                            {game.log
                                .slice(-12)
                                .reverse()
                                .map((entry) => {
                                    const player = players.find((q) => q.id === entry.playerId);
                                    return (
                                        <li key={entry.id}>
                                            {player ? (
                                                <i
                                                    className="chip"
                                                    style={{ backgroundColor: "var(--" + player.color + "-piece)" }}
                                                />
                                            ) : (
                                                <Trophy size={15} />
                                            )}
                                            <span>{formatLogEntry(entry, i18n.language)}</span>
                                        </li>
                                    );
                                })}
                        </ol>
                    </section>
                </aside>
            </div>
        </main>
    );
}

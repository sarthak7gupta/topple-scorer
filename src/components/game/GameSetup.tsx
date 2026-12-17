import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowUp, ArrowDown, HelpCircle } from "lucide-react";
import { useGameState } from "../../hooks/useGameState";
import { validateGameConfig } from "../../lib/game/validation";
import { loadGameConfig, saveGameConfig } from "../../lib/utils/storage";
import { getSoundEnabled } from "../../lib/utils/sound";
import type { GameConfig, PlayerConfig, PlayerColor } from "../../lib/types/game";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from "../ui/select";
import { Tutorial } from "../tutorial/Tutorial";

const colors: PlayerColor[] = ["pink", "yellow", "orange", "purple"];
export function GameSetup({ back }: { back?: () => void }) {
    const { t } = useTranslation(),
        { setupGame } = useGameState();
    const [saved] = useState(loadGameConfig);
    const [players, setPlayers] = useState<PlayerConfig[]>(
        () =>
            saved?.players ??
            colors
                .slice(0, 3)
                .map((color, order) => ({ color, order, name: t("setup.playerDefault", { number: order + 1 }) }))
    );
    const [goal, setGoal] = useState(String(saved?.victoryPoints ?? 100));
    const [mode, setMode] = useState<GameConfig["mode"]>(saved?.mode ?? "digital");
    const [errors, setErrors] = useState<string[]>([]);
    function editPlayers(next: PlayerConfig[]) {
        setErrors([]);
        setPlayers(next);
    }
    function editGoal(value: string) {
        setErrors([]);
        setGoal(value);
    }
    const count = players.length;
    const extras = colors.filter((c) => !players.some((p) => p.color === c));
    const pair = count === 2;
    function secondary(i: number) {
        const other = players[1 - i]?.color2;
        return players[i].color2 ?? (other ? extras.find((c) => c !== other) : extras[i]);
    }
    function resize(n: number) {
        const list = players.slice(0, n).map((p) => ({ ...p, color2: undefined }));
        while (list.length < n)
            list.push({
                name: t("setup.playerDefault", { number: list.length + 1 }),
                color: extras[list.length - count],
                order: list.length,
                color2: undefined,
            });
        editPlayers(list);
    }
    function move(i: number, j: number) {
        const list = [...players];
        list.splice(j, 0, ...list.splice(i, 1));
        editPlayers(list);
    }
    function start() {
        const config: GameConfig = {
            playerCount: count,
            mode,
            victoryPoints: Number(goal),
            soundEnabled: getSoundEnabled(),
            players: players.map((p, i) => ({
                ...p,
                name: p.name.trim(),
                order: i,
                color2: pair ? secondary(i) : undefined,
            })),
        };
        const result = validateGameConfig(config, t);
        if (!result.valid) return setErrors(result.errors);
        saveGameConfig(config);
        setupGame(config);
    }
    return (
        <main className="setup panel">
            <header>
                <button onClick={back} aria-label={t("common.previous")}>
                    <ArrowLeft />
                </button>
                <h1>{t("setup.title")}</h1>
                <Tutorial>
                    <button aria-label={t("setup.showTutorial")}>
                        <HelpCircle />
                    </button>
                </Tutorial>
            </header>
            <div className="choices">
                {(["digital", "physical"] as const).map((m) => (
                    <button
                        key={m}
                        aria-pressed={mode === m}
                        onClick={() => {
                            setErrors([]);
                            setMode(m);
                        }}
                    >
                        {t("new." + m)}
                    </button>
                ))}
            </div>
            <p>{t("new." + mode + "Hint")}</p>
            <div className="flex gap-3">
                {["playerCount", "victoryPoints"].map((k, i) => (
                    <label key={k} className="flex-1 min-w-0 text-sm font-bold">
                        {t("setup." + k)}
                        {i === 0 ? (
                            <Select value={String(count)} onValueChange={(v) => resize(Number(v))}>
                                <SelectTrigger aria-label={t("setup.playerCount")}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[2, 3, 4].map((n) => (
                                        <SelectItem key={n} value={String(n)}>
                                            {n} {t("setup.players")}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        ) : (
                            <Input
                                type="number"
                                id="victoryPoints"
                                min="1"
                                max={Number.MAX_SAFE_INTEGER}
                                step="1"
                                value={goal}
                                onChange={(e) => editGoal(e.target.value)}
                            />
                        )}
                    </label>
                ))}
            </div>
            <div className="flex gap-2 justify-end">
                {[50, 100, 150].map((n) => (
                    <button key={n} className="rounded-xl bg-secondary px-4 py-1" onClick={() => editGoal(String(n))}>
                        {n}
                    </button>
                ))}
            </div>
            {players.map((p, i) => (
                <div
                    className="playerRow"
                    key={i}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("application/x-topple-player", String(i))}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                        e.preventDefault();
                        const data = e.dataTransfer.getData("application/x-topple-player");
                        if (!/^[0-3]$/.test(data)) return;
                        const from = Number(data);
                        if (from !== i && from < count) move(from, i);
                    }}
                >
                    {(["color", "color2"] as const).slice(0, pair ? 2 : 1).map((key) => {
                        const color = p[key] ?? secondary(i) ?? extras[i];
                        return (
                            <Select
                                key={key}
                                value={color}
                                onValueChange={(v) => {
                                    const list = players.map((q, j) => ({
                                        ...q,
                                        color2: pair ? secondary(j) : undefined,
                                    }));
                                    for (const q of list) {
                                        if (q.color === v && color) q.color = color;
                                        else if (q.color2 === v) q.color2 = color;
                                    }
                                    list[i][key] = v as PlayerColor;
                                    editPlayers(list);
                                }}
                            >
                                <SelectTrigger
                                    id={`player-${i}-${key}`}
                                    aria-label={p.name + " " + t("setup." + key) + " " + t("setup." + color)}
                                >
                                    <i className="chip" style={{ backgroundColor: `var(--${color}-piece)` }} />
                                </SelectTrigger>
                                <SelectContent>
                                    {colors.map((c) => (
                                        <SelectItem key={c} value={c}>
                                            {t("setup." + c)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        );
                    })}
                    <Input
                        id={`player-${i}-name`}
                        aria-label={t("setup.player", { number: i + 1 })}
                        maxLength={24}
                        value={p.name}
                        onChange={(e) =>
                            editPlayers(players.map((q, j) => (j === i ? { ...p, name: e.target.value } : q)))
                        }
                    />
                    {[ArrowUp, ArrowDown].map((Icon, k) => (
                        <button
                            key={k}
                            disabled={!players[i + 2 * k - 1]}
                            aria-label={t(k ? "setup.moveDown" : "setup.moveUp", { number: i + 1 })}
                            onClick={() => move(i, i + 2 * k - 1)}
                        >
                            <Icon size={18} />
                        </button>
                    ))}
                </div>
            ))}
            {errors.length > 0 && (
                <div role="alert" className="text-red-700">
                    {errors.join(" · ")}
                </div>
            )}
            <Button size="lg" onClick={start}>
                {t("setup.startGame")}
            </Button>
        </main>
    );
}

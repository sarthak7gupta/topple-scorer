import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useGameState } from "../../hooks/useGameState";
import { useSound } from "../../hooks/useSound";
import { rollDice } from "../../lib/utils/dice";
import { Button } from "../ui/button";
import { Dice3D } from "./Dice3D";
import { GameMenu } from "./GameMenu";

export function InitialDiceRoll() {
    const { game, dispatch } = useGameState(),
        { t } = useTranslation(),
        { playSound } = useSound();
    const [rolls, setRolls] = useState<{ playerId: string; roll: number }[]>([]);
    const [rolling, setRolling] = useState(false);
    useEffect(() => {
        if (!rolls.length) return;
        setRolling(true);
        const timer = setTimeout(() => setRolling(false), 450);
        return () => clearTimeout(timer);
    }, [rolls]);
    useEffect(() => {
        if (!rolls.length) return;
        const tied = rolls.filter((r) => r.roll === Math.max(...rolls.map((p) => p.roll)));
        const timer = setTimeout(() => {
            if (tied.length > 1) setRolls(tied.map((r) => ({ ...r, roll: rollDice() })));
            else dispatch({ type: "INITIAL_DICE_ROLL", payload: { rolls } });
        }, 1450);
        return () => clearTimeout(timer);
    }, [rolls, dispatch]);
    if (!game) return null;
    const auto = game.mode !== "physical";
    return (
        <main className="panel setup">
            <header>
                <h1>{t("initialRoll.title")}</h1>
                <GameMenu />
            </header>
            <p>{t(auto ? "initialRoll.description" : "new.choose")}</p>
            {game.players.map((p) => {
                const r = rolls.find((r) => r.playerId === p.id);
                return (
                    <button
                        key={p.id}
                        disabled={auto}
                        className="starter"
                        onClick={() =>
                            dispatch({ type: "INITIAL_DICE_ROLL", payload: { rolls: [{ playerId: p.id, roll: 6 }] } })
                        }
                    >
                        <i className="chip" style={{ backgroundColor: `var(--${p.color}-piece)` }} />
                        {p.name}
                        {r && (
                            <span aria-label={String(r.roll)}>
                                <Dice3D size={32} value={r.roll} isRolling={rolling} />
                            </span>
                        )}
                    </button>
                );
            })}
            {auto && (
                <Button
                    disabled={!!rolls.length}
                    onClick={() => {
                        playSound("dice");
                        setRolls(game.players.map((p) => ({ playerId: p.id, roll: rollDice() })));
                    }}
                >
                    {t("initialRoll.rollForAll")}
                </Button>
            )}
        </main>
    );
}

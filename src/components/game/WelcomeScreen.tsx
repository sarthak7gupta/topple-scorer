import { useTranslation } from "react-i18next";
import { ArrowRight, Dices, Trophy, Users, Layers, Settings } from "lucide-react";
import { useGameState } from "../../hooks/useGameState";
import { SettingsBar } from "../settings/SettingsBar";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Button } from "../ui/button";
import tower from "../../assets/topple-tower.webp";
import { Dice3D } from "./Dice3D";
import { HelpDialog } from "./HelpDialog";

function Tower() {
    return (
        <div className="toy" aria-hidden="true">
            <img src={tower} width="1400" height="1300" alt="" />
            <svg viewBox="0 0 500 464" className="absolute inset-0 w-full">
                {[
                    [86, 55],
                    [413, 77],
                    [89, 298],
                    [459, 260],
                ].map(([x, y], i) => (
                    <path
                        key={x}
                        transform={`translate(${x} ${y}) scale(${i % 2 ? 0.75 : 1})`}
                        fill={i % 2 ? "#ec4382" : "#284acc"}
                        d="M0-23Q2-2 19 0Q2 2 0 23Q-2 2-19 0Q-2-2 0-23"
                    />
                ))}
            </svg>
            <div>
                <Dice3D value={5} size={56} isRolling={false} />
            </div>
        </div>
    );
}

export function WelcomeScreen({ onStart }: { onStart: () => void }) {
    const { t } = useTranslation();
    const { game } = useGameState();
    const action =
        !game || game.status === "setup"
            ? t("welcome.startButton")
            : game.status === "gameEnd"
              ? t("welcome.viewResults")
              : t("welcome.resumeGame");
    return (
        <main className="home">
            <header>
                <strong>
                    <Layers />
                    {t("welcome.title")}
                </strong>
                <HelpDialog />
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm" aria-label={t("common.settings")}>
                            <Settings size={18} />
                        </Button>
                    </DialogTrigger>
                    <DialogContent aria-describedby={undefined}>
                        <DialogTitle>{t("common.settings")}</DialogTitle>
                        <SettingsBar />
                    </DialogContent>
                </Dialog>
            </header>
            <section className="intro">
                <Tower />
                <div>
                    <b className="eyebrow">
                        <Users size={17} /> {t("new.group")}
                    </b>
                    <h1>
                        {t("new.head")} <em>{t("new.accent")}</em>
                    </h1>
                    <p>{t("new.about")}</p>
                    <Button size="lg" onClick={onStart}>
                        {action} <ArrowRight />
                    </Button>
                </div>
            </section>
            <section className="steps">
                {[Users, Dices, Trophy].map((Icon, i) => (
                    <article key={i}>
                        <Icon />
                        <div>
                            <h2>{t("new.step" + i)}</h2>
                            <p>{t("new.body" + i)}</p>
                        </div>
                    </article>
                ))}
            </section>
        </main>
    );
}

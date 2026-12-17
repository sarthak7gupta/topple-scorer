import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { GameProvider } from "./contexts/GameContext";
import { GameLayout } from "./components/layout/GameLayout";
import { WelcomeScreen } from "./components/game/WelcomeScreen";
import { GameSetup } from "./components/game/GameSetup";
import { InitialDiceRoll } from "./components/game/InitialDiceRoll";
import { RoundEndScreen } from "./components/game/RoundEndScreen";
import { GameEndScreen } from "./components/game/GameEndScreen";
import { Table } from "./components/game/Table";
import { SettingsBar } from "./components/settings/SettingsBar";
import { useGameState } from "./hooks/useGameState";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import "./index.css";

const homePath = import.meta.env.BASE_URL;
const scorerPath = homePath + "app";

function isHome() {
    return ![scorerPath, scorerPath + "/", scorerPath + "/index.html"].includes(location.pathname);
}

function GameContent() {
    const { game, isLoading } = useGameState();
    const [showWelcome, setShowWelcome] = useState(isHome);
    const hadGame = useRef(false);

    function navigate(path: string) {
        history.pushState(null, "", path);
        setShowWelcome(isHome());
        window.scrollTo(0, 0);
    }

    useEffect(() => {
        const onPopState = () => setShowWelcome(isHome());
        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);

    // A reset returns home, but opening the scorer without a save starts setup.
    useEffect(() => {
        if (hadGame.current && !game) navigate(homePath);
        hadGame.current = !!game;
    }, [game]);

    useKeyboardShortcuts(!showWelcome && !isLoading);

    const { t } = useTranslation();

    if (isLoading) {
        return (
            <>
                <div className="flex justify-end mb-2">
                    <SettingsBar />
                </div>
                <div className="text-center">
                    <p className="text-muted-foreground">{t("common.loading")}</p>
                </div>
            </>
        );
    }

    if (showWelcome) {
        return <WelcomeScreen onStart={() => navigate(scorerPath)} />;
    }

    if (!game || game.status === "setup") {
        return <GameSetup back={() => navigate(homePath)} />;
    }

    // Show initial dice roll ONLY at the start of round 1, before any gameplay
    // Check if gameplay has started by looking for pieces on the board or gameplay log entries
    const hasPiecesOnBoard = game.board.cells.some((row) => row.some((cell) => cell.stack.length > 0));
    const hasGameplayLogEntries = game.log.some(
        (entry) => entry.type === "dice_roll" || entry.type === "placement" || entry.type === "score"
    );
    const gameplayHasStarted = hasPiecesOnBoard || hasGameplayLogEntries;

    const currentPlayer = game.players[game.currentPlayerIndex];
    const needsInitialRoll =
        game.roundNumber === 1 &&
        !gameplayHasStarted &&
        (game.players.every((p) => !p.isActive) || (currentPlayer && !currentPlayer.isActive));

    if (needsInitialRoll) {
        return <InitialDiceRoll />;
    }

    // Show round end / new round UI
    if (game.status === "roundEnd") {
        return <RoundEndScreen />;
    }

    // Show game end screen
    if (game.status === "gameEnd") {
        return <GameEndScreen />;
    }

    return <Table />;
}

function App() {
    return (
        <GameProvider>
            <GameLayout>
                <GameContent />
            </GameLayout>
        </GameProvider>
    );
}

export default App;

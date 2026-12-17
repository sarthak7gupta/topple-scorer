import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { getSoundEnabled, setSoundEnabled } from "../lib/utils/sound";
import { useGameState } from "./useGameState";

/**
 * Custom hook for keyboard shortcuts
 * Must be called within GameProvider
 */
export function useKeyboardShortcuts(enabled: boolean) {
    const { game, undo, canUndo, redo, canRedo, resetGame } = useGameState();

    const { t } = useTranslation();
    useEffect(() => {
        if (!enabled) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            // Don't trigger shortcuts when typing in inputs
            if (
                event.target instanceof HTMLInputElement ||
                event.target instanceof HTMLTextAreaElement ||
                (event.target instanceof HTMLElement && event.target.isContentEditable)
            ) {
                return;
            }

            // Don't trigger if a dialog is open
            const isDialogOpen = document.querySelector('[role="dialog"]') !== null;
            if (isDialogOpen) {
                return;
            }

            switch (event.key) {
                case " ":
                case "Enter":
                    // Roll dice
                    if (
                        !(event.target instanceof HTMLButtonElement) &&
                        game?.players.some((p) => p.isActive) &&
                        game.mode !== "physical" &&
                        game.status === "playing" &&
                        !game.diceRoll
                    ) {
                        event.preventDefault();
                        if (!event.repeat) document.getElementById("app-roll")?.click();
                    }
                    break;

                case "z":
                case "Z": {
                    // Ctrl/Cmd+Z: Undo
                    // Ctrl/Cmd+Shift+Z: Redo
                    const isModifierPressed = event.metaKey || event.ctrlKey;
                    const isShiftPressed = event.shiftKey;

                    if (isModifierPressed) {
                        if (isShiftPressed) {
                            // Cmd/Ctrl+Shift+Z: Redo
                            if (canRedo) {
                                event.preventDefault();
                                redo();
                            }
                            // Cmd/Ctrl+Z: Undo
                        } else if (canUndo) {
                            event.preventDefault();
                            undo();
                        }
                    }
                    break;
                }

                case "y":
                case "Y": {
                    // Ctrl/Cmd+Y: Redo
                    const isModifierPressed = event.metaKey || event.ctrlKey;
                    if (isModifierPressed && canRedo) {
                        event.preventDefault();
                        redo();
                    }
                    break;
                }

                case "r":
                case "R": {
                    if (game && !event.metaKey && !event.ctrlKey && !event.repeat) {
                        event.preventDefault();
                        if (confirm(t("menu.resetConfirm"))) resetGame();
                    }
                    break;
                }

                case "/": {
                    // Cmd/Ctrl+/ to open menu
                    const isModifierPressed = event.metaKey || event.ctrlKey;
                    if (isModifierPressed) {
                        event.preventDefault();
                        const menuButton = document.getElementById("game-menu-button");
                        if (menuButton && game && game.status !== "setup") {
                            menuButton.click();
                        }
                    }
                    break;
                }

                case "m":
                case "M": {
                    // Toggle sound
                    event.preventDefault();
                    const currentSoundEnabled = getSoundEnabled();
                    setSoundEnabled(!currentSoundEnabled);
                    break;
                }
            }
        };

        globalThis.addEventListener("keydown", handleKeyDown);
        return () => {
            globalThis.removeEventListener("keydown", handleKeyDown);
        };
    }, [enabled, game, undo, canUndo, redo, canRedo, resetGame, t]);
}

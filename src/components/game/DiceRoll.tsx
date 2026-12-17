import { useTranslation } from "react-i18next";
import { useGameState } from "../../hooks/useGameState";
import { useSound } from "../../hooks/useSound";
import { getSoundEnabled } from "../../lib/utils/sound";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { useState, useEffect, useRef, useMemo } from "react";
import { Dices, Settings } from "lucide-react";
import type { PlayerColor } from "../../lib/types/player";
import { Dice3D } from "./Dice3D";

export function DiceRoll() {
    const { t } = useTranslation();
    const { game, rollDice, currentPlayer, triggerTopple, selectedColor, setSelectedColor } = useGameState();
    const { playSound } = useSound();
    const [isRolling, setIsRolling] = useState(false);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const previousDiceRollRef = useRef<number | null>(null);
    const isButtonRollRef = useRef<boolean>(false);
    const [showPlayerSelect, setShowPlayerSelect] = useState(false);
    const [selectedTopplePlayerId, setSelectedTopplePlayerId] = useState<string | null>(null);

    // Cleanup interval on unmount
    useEffect(() => {
        const currentInterval = intervalRef.current;
        return () => {
            if (currentInterval) {
                clearInterval(currentInterval);
            }
        };
    }, []);

    // Handle external dice rolls (e.g., from keyboard shortcuts)
    useEffect(() => {
        // If diceRoll changed from null/undefined to a value and we're not already rolling,
        // and it wasn't initiated by the button, it means the roll was triggered externally (e.g., keyboard shortcut)
        if (game?.diceRoll && previousDiceRollRef.current === null && !isRolling && !isButtonRollRef.current) {
            setIsRolling(true);

            // Play dice rolling sound effect (MP3 file)
            if (getSoundEnabled()) {
                const baseUrl = ((import.meta as any).env?.BASE_URL || "/") as string;
                const diceAudio = new Audio(`${baseUrl}assets/dice.mp3`);
                diceAudio.play().catch((error) => {
                    console.warn("Failed to play dice sound:", error);
                });
            }

            // After 1000ms, stop the rolling state
            setTimeout(() => {
                setIsRolling(false);
                // Play the completion sound after roll is done
                playSound("dice");
            }, 1000);
        }
        // Reset the button roll flag after the roll is processed
        if (game?.diceRoll && previousDiceRollRef.current === null) {
            isButtonRollRef.current = false;
        }
        // Update the ref to track the previous dice roll value
        previousDiceRollRef.current = game?.diceRoll || null;
    }, [game?.diceRoll, isRolling, playSound]);

    // Find the last player who placed a piece (default to current player)
    const lastPlayerWhoPlacedPiece = useMemo(() => {
        if (!game?.log) return currentPlayer;
        // Find the last placement entry in the log
        const lastPlacement = [...game.log].reverse().find((entry) => entry.type === "placement");
        if (lastPlacement?.playerId) {
            return game.players.find((p) => p.id === lastPlacement.playerId) || currentPlayer;
        }
        return currentPlayer;
    }, [game?.log, game?.players, currentPlayer]);

    // Get the selected topple player (default to last player who placed a piece)
    const topplePlayer = useMemo(() => {
        if (selectedTopplePlayerId) {
            return game?.players.find((p) => p.id === selectedTopplePlayerId) || lastPlayerWhoPlacedPiece;
        }
        return lastPlayerWhoPlacedPiece;
    }, [selectedTopplePlayerId, game?.players, lastPlayerWhoPlacedPiece]);

    if (game?.status !== "playing") {
        return null;
    }

    // Allow rolling if there's a current player, even if not marked active
    // The reducer will handle activation if needed
    const canRoll = !game.diceRoll && currentPlayer && !isRolling;
    const canTopple = currentPlayer;

    const handleRoll = () => {
        if (!canRoll) return;
        setIsRolling(true);
        isButtonRollRef.current = true; // Mark that this roll was initiated by the button

        // Play dice rolling sound effect (MP3 file)
        const baseUrl = ((import.meta as any).env?.BASE_URL || "/") as string;
        const diceAudio = new Audio(`${baseUrl}assets/dice.mp3`);
        diceAudio.play().catch((error) => {
            console.warn("Failed to play dice sound:", error);
        });

        // After 1000ms, perform the actual roll
        setTimeout(() => {
            rollDice();
            setIsRolling(false);
            // Play the completion sound after roll is done
            playSound("dice");
        }, 1000);
    };

    const handleTopple = () => {
        if (!canTopple || !topplePlayer) return;
        playSound("topple");
        triggerTopple(topplePlayer.id);
        // Reset selection after topple
        setSelectedTopplePlayerId(null);
    };

    const handleOpenPlayerSelect = () => {
        setShowPlayerSelect(true);
    };

    const handleSelectPlayer = (playerId: string) => {
        setSelectedTopplePlayerId(playerId);
        setShowPlayerSelect(false);
    };

    // Check if 2-player mode
    const isTwoPlayerMode = currentPlayer?.color2 !== undefined;
    const availableColors: PlayerColor[] =
        isTwoPlayerMode && currentPlayer
            ? [currentPlayer.color, currentPlayer.color2].filter((c): c is PlayerColor => c !== undefined)
            : [];

    const colorMap: Record<PlayerColor, { nameKey: string; bg: string; border: string }> = {
        pink: {
            nameKey: "setup.pink",
            bg: "bg-pink-piece",
            border: "border-pink-500",
        },
        yellow: {
            nameKey: "setup.yellow",
            bg: "bg-yellow-piece",
            border: "border-yellow-500",
        },
        orange: {
            nameKey: "setup.orange",
            bg: "bg-orange-piece",
            border: "border-orange-500",
        },
        purple: {
            nameKey: "setup.purple",
            bg: "bg-purple-piece",
            border: "border-purple-500",
        },
    };

    return (
        <Card className="w-full mx-auto" role="region" aria-label={t("dice.turnActions")}>
            <CardHeader>
                <CardTitle id="turn-actions-title">{t("dice.turnActions")}</CardTitle>
                <CardDescription id="turn-actions-description">
                    {currentPlayer
                        ? t("dice.playerTurn", {
                              playerName: currentPlayer.name,
                          })
                        : t("dice.waitingForPlayer")}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Color Selection for 2-Player Mode - Always visible when it's player's turn */}
                {isTwoPlayerMode && availableColors.length > 0 && currentPlayer && (
                    <div className="space-y-2 pb-4 border-b">
                        <Label htmlFor="color-select" className="text-sm font-semibold">
                            {t("dice.selectColor")}
                        </Label>
                        <Select
                            value={selectedColor || currentPlayer.color || ""}
                            onValueChange={(value) => {
                                const newColor = value as PlayerColor;
                                setSelectedColor(newColor);
                            }}
                        >
                            <SelectTrigger id="color-select" className="w-full">
                                <SelectValue>
                                    {(() => {
                                        const displayColor = selectedColor || currentPlayer.color;
                                        if (displayColor && displayColor in colorMap) {
                                            const colorInfo = colorMap[displayColor];
                                            return (
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className={`w-4 h-4 rounded-full border-2 ${colorInfo.bg} ${colorInfo.border}`}
                                                    />
                                                    <span>{t(colorInfo.nameKey)}</span>
                                                </div>
                                            );
                                        }
                                        return t("dice.selectColor");
                                    })()}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {availableColors.map((color) => {
                                    const colorInfo = colorMap[color];
                                    const remaining = currentPlayer?.piecesRemainingByColor?.[color] ?? 0;
                                    const isDisabled = remaining === 0;
                                    return (
                                        <SelectItem key={color} value={color} disabled={isDisabled}>
                                            <div className="flex items-center justify-between gap-2 w-full">
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className={`w-4 h-4 rounded-full border-2 ${colorInfo.bg} ${colorInfo.border}`}
                                                    />
                                                    <span>{t(colorInfo.nameKey)}</span>
                                                </div>
                                                {isTwoPlayerMode && (
                                                    <span className="text-xs text-muted-foreground">
                                                        ({remaining} {t("dice.piecesRemaining")})
                                                    </span>
                                                )}
                                            </div>
                                        </SelectItem>
                                    );
                                })}
                            </SelectContent>
                        </Select>
                    </div>
                )}

                {/* Dice Roll Section */}
                <div className="space-y-2">
                    {game.diceRoll || isRolling ? (
                        <div className="space-y-3 text-center">
                            <div className="flex justify-center pt-1">
                                <Dice3D value={game.diceRoll || 1} isRolling={isRolling} />
                            </div>
                            {!isRolling && game.diceRoll && (
                                <Badge className="bg-accent px-3 py-1 text-sm text-accent-foreground">
                                    {game.diceRoll === 1 && t("dice.placeCenterOnly")}
                                    {game.diceRoll >= 2 &&
                                        game.diceRoll <= 5 &&
                                        t("dice.placeOnLevel", {
                                            level: game.diceRoll,
                                        })}
                                    {game.diceRoll === 6 && t("dice.placeAnywhere")}
                                </Badge>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2 text-center">
                            <Button
                                onClick={handleRoll}
                                disabled={!canRoll}
                                size="lg"
                                className="h-14 w-full text-lg"
                                title={canRoll ? t("dice.clickToRollShortcut") : t("dice.cannotRoll")}
                                aria-label={canRoll ? t("dice.rollDice") : t("dice.cannotRoll")}
                                aria-describedby="turn-actions-description"
                            >
                                <Dices className="!size-5" aria-hidden="true" />
                                {t("dice.rollDice")}
                            </Button>
                            {!canRoll && (
                                <p className="text-sm text-muted-foreground">
                                    {currentPlayer ? t("game.waitingForTurn") : t("dice.noActivePlayer")}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Topple Section */}
                <div className="space-y-3 border-t pt-4">
                    <p className="text-sm font-semibold text-foreground mb-2">{t("topple.title")}</p>
                    <p className="text-sm text-muted-foreground mb-3">{t("topple.description")}</p>
                    <div className="flex items-center gap-2">
                        <div className="well flex flex-1 items-center gap-2 rounded-xl bg-muted p-2">
                            <span className="text-sm text-muted-foreground">{t("topple.penaltyPlayer")}:</span>
                            <span className="text-sm font-semibold text-foreground">
                                {topplePlayer?.name || t("topple.noPlayer")}
                            </span>
                        </div>
                        <Button
                            onClick={handleOpenPlayerSelect}
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            aria-label={t("topple.selectPlayer")}
                            title={t("topple.selectPlayer")}
                        >
                            <Settings className="w-4 h-4" />
                        </Button>
                    </div>
                    <Button
                        onClick={handleTopple}
                        disabled={!canTopple || !topplePlayer}
                        variant="destructive"
                        size="lg"
                        className="h-14 w-full text-lg"
                        aria-label={canTopple ? t("topple.ariaLabel") : t("topple.cannotMarkToppled")}
                        aria-describedby="turn-actions-description"
                    >
                        {canTopple ? <>{t("topple.button")}?</> : t("topple.cannotMarkToppled")}
                    </Button>
                    <p className="text-sm text-muted-foreground">{t("topple.message")}</p>
                </div>

                {/* Player Selection Dialog */}
                <Dialog open={showPlayerSelect} onOpenChange={setShowPlayerSelect}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t("topple.selectPlayerTitle")}</DialogTitle>
                            <DialogDescription>{t("topple.selectPlayerDescription")}</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-2 py-4">
                            {game?.players.map((player) => (
                                <Button
                                    key={player.id}
                                    variant={selectedTopplePlayerId === player.id ? "default" : "outline"}
                                    className="w-full justify-start"
                                    onClick={() => handleSelectPlayer(player.id)}
                                >
                                    {player.name}
                                    {player.id === lastPlayerWhoPlacedPiece?.id && (
                                        <Badge variant="secondary" className="ml-2">
                                            {t("topple.default")}
                                        </Badge>
                                    )}
                                </Button>
                            ))}
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setShowPlayerSelect(false)} className="w-full">
                                {t("common.close")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </CardContent>
        </Card>
    );
}

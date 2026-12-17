import type { TFunction } from "i18next";
import type { GameConfig } from "../types/game";
import type { PlayerColor } from "../types/player";

const validColors = new Set<PlayerColor>(["pink", "yellow", "orange", "purple"]);

export function validateGameConfig(
    config: GameConfig,
    t?: TFunction
): {
    valid: boolean;
    errors: string[];
} {
    const errors: string[] = [];
    if (!Number.isInteger(config.playerCount) || config.playerCount < 2 || config.playerCount > 4) {
        errors.push(t?.("validation.count") ?? "Player count must be between 2 and 4");
    }
    if (config.players.length !== config.playerCount) {
        errors.push(
            t?.("validation.length", { actual: config.players.length, expected: config.playerCount }) ??
                `Players array length (${config.players.length}) must match player count (${config.playerCount})`
        );
    }
    if (config.victoryPoints <= 0 || !Number.isSafeInteger(config.victoryPoints)) {
        errors.push(t?.("validation.goal") ?? "Victory points must be a positive integer");
    }

    const usedColors = new Set<PlayerColor>();
    const usedOrders = new Set<number>();
    for (const [index, player] of config.players.entries()) {
        const number = index + 1;
        const prefix = t?.("setup.player", { number }) ?? `Player ${number}`;
        const error = (message: string) => errors.push(`${prefix}: ${message}`);
        if (!player.name?.trim()) {
            error(t?.("validation.name") ?? "Name is required");
        }
        const colors = config.playerCount === 2 && player.color2 ? [player.color, player.color2] : [player.color];
        for (const [slot, color] of colors.entries()) {
            if (!validColors.has(color)) {
                error(
                    t?.(slot ? "validation.second" : "validation.color", { color }) ??
                        `Invalid ${slot ? "second " : ""}color ${color}`
                );
            }
            if (slot && color === player.color) {
                error(t?.("validation.distinct") ?? "Primary and secondary colors must be different");
            }
            if (usedColors.has(color)) {
                error(
                    t?.("validation.usedColor", { color: validColors.has(color) ? t("setup." + color) : color }) ??
                        `Color ${color} is already used`
                );
            }
            usedColors.add(color);
        }
        if (!Number.isInteger(player.order) || player.order < 0 || player.order >= 4) {
            error(t?.("validation.order") ?? "Order must be between 0 and 3");
        }
        if (usedOrders.has(player.order)) {
            error(t?.("validation.usedOrder", { order: player.order }) ?? `Order ${player.order} is already used`);
        }
        usedOrders.add(player.order);
    }
    return { valid: errors.length === 0, errors };
}

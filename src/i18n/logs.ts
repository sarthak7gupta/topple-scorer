import type { GameLogEntry } from "../lib/types/game";

interface LogMessages {
    start: (round: number) => string;
    end: (round: number, toppled: boolean) => string;
    won: (players: string, score: number, tied: boolean) => string;
    roll: (player: string, value: number) => string;
    place: (player: string, row: number, col: number) => string;
    topple: string;
    bonus: string;
    penalty: string;
    row: string;
    column: string;
    diagonal: string;
    completed: string;
    added: string;
    stack: (height: number) => string;
}

export const logMessages: Record<"en" | "es" | "fr" | "de", LogMessages> = {
    en: {
        start: (r) => (r === 1 ? "Game started - Round 1" : `Round ${r} started`),
        end: (r, t) => `Round ${r} ended (${t ? "topple occurred" : "all pieces played"})`,
        won: (p, n, tied) => `${p} ${tied ? "tied for first" : "won"} with ${n} points`,
        roll: (p, n) => `${p} rolled a ${n}`,
        place: (p, r, c) => `${p} placed a piece at row ${r}, col ${c}`,
        topple: "Caused a topple",
        bonus: "Topple bonus",
        penalty: "Last piece penalty",
        row: "row",
        column: "column",
        diagonal: "diagonal",
        completed: "Completed",
        added: "Added to completed",
        stack: (n) => `Stack of ${n} pieces`,
    },
    es: {
        start: (r) => `Comienza la ronda ${r}`,
        end: (r, t) => `Fin de la ronda ${r} (${t ? "derrumbe" : "se jugaron todas las fichas"})`,
        won: (p, n, tied) => `${p} ${tied ? "empatan en primer lugar" : "gana"} con ${n} puntos`,
        roll: (p, n) => `${p} sacó un ${n}`,
        place: (p, r, c) => `${p} colocó una ficha en la fila ${r}, columna ${c}`,
        topple: "Derrumbe",
        bonus: "Bonificación por derrumbe",
        penalty: "Penalización por la última ficha",
        row: "fila",
        column: "columna",
        diagonal: "diagonal",
        completed: "Líneas completadas",
        added: "Ficha añadida a una línea completa",
        stack: (n) => `Pila de ${n} fichas`,
    },
    fr: {
        start: (r) => `Début de la manche ${r}`,
        end: (r, t) => `Fin de la manche ${r} (${t ? "chute" : "tous les pions ont été joués"})`,
        won: (p, n, tied) => `${p} ${tied ? "gagnent à égalité" : "gagne"} avec ${n} points`,
        roll: (p, n) => `${p} a obtenu un ${n}`,
        place: (p, r, c) => `${p} a placé un pion à la ligne ${r}, colonne ${c}`,
        topple: "Chute provoquée",
        bonus: "Bonus de chute",
        penalty: "Pénalité du dernier pion",
        row: "ligne",
        column: "colonne",
        diagonal: "diagonale",
        completed: "Lignes complétées",
        added: "Ajout à une ligne complète",
        stack: (n) => `Pile de ${n} pions`,
    },
    de: {
        start: (r) => `Runde ${r} beginnt`,
        end: (r, t) => `Runde ${r} beendet (${t ? "Einsturz" : "alle Steine gespielt"})`,
        won: (p, n, tied) => `${p} ${tied ? "teilen sich den Sieg" : "gewinnt"} mit ${n} Punkten`,
        roll: (p, n) => `${p} hat eine ${n} gewürfelt`,
        place: (p, r, c) => `${p} hat einen Stein in Reihe ${r}, Spalte ${c} platziert`,
        topple: "Einsturz verursacht",
        bonus: "Einsturzbonus",
        penalty: "Strafe für den letzten Stein",
        row: "Reihe",
        column: "Spalte",
        diagonal: "Diagonale",
        completed: "Vervollständigt",
        added: "Zu einer vollständigen Linie hinzugefügt",
        stack: (n) => `Stapel mit ${n} Steinen`,
    },
};

// Older saves only recorded the English sentence. Match its suffix so names can contain dice text.
export function loggedDiceRoll(entry: GameLogEntry): number | undefined {
    const value = entry.diceRoll ?? Number(/rolled a ([1-6])$/.exec(entry.message)?.[1]);
    return Number.isInteger(value) && value >= 1 && value <= 6 ? value : undefined;
}

function lineLabel(id: string, messages: LogMessages) {
    const [direction, index] = id.split("-");
    if (direction === "horizontal") return `${messages.row} ${String.fromCharCode(65 + Number(index))}`;
    if (direction === "vertical") return `${messages.column} ${Number(index) + 1}`;
    return `${messages.diagonal} ${index === "1" ? "↘" : "↙"}`;
}

export function formatLogEntry(entry: GameLogEntry, language: string): string {
    const code = language.split("-")[0];
    const m = logMessages[code === "es" || code === "fr" || code === "de" ? code : "en"];
    const { playerName, position, points, reason, winnerNames, winningScore, roundNumber } = entry;
    if (entry.type === "round_start") return m.start(roundNumber);
    if (entry.type === "round_end" && entry.toppleOccurred !== undefined)
        return m.end(roundNumber, entry.toppleOccurred);
    if (entry.type === "game_end" && winnerNames?.length && winningScore !== undefined) {
        return m.won(winnerNames.join(", "), winningScore, winnerNames.length > 1);
    }
    if (!playerName) return entry.message;
    if (entry.type === "dice_roll") {
        const value = loggedDiceRoll(entry);
        return value ? m.roll(playerName, value) : entry.message;
    }
    if (entry.type === "placement" && position) return m.place(playerName, position.row + 1, position.col + 1);
    if (points === undefined) return entry.message;
    const score = `${playerName} ${points > 0 ? "+" : ""}${points}`;
    if (entry.type === "topple") return `${score} · ${m.topple}`;
    if (entry.type !== "score") return entry.message;
    if (reason === "topple_bonus") return `${score} · ${m.bonus}`;
    if (reason === "last_piece_penalty") return `${score} · ${m.penalty}`;
    if (reason === "tall_stack" && entry.stackHeight) return `${score} · ${m.stack(entry.stackHeight)}`;
    if ((reason === "row_completion" || reason === "completed_row_bonus") && entry.lineIds?.length) {
        const lines = entry.lineIds.map((id) => lineLabel(id, m)).join(", ");
        return `${score} · ${reason === "row_completion" ? m.completed : m.added}: ${lines}`;
    }
    return entry.message;
}

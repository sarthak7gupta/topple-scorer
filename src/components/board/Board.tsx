import { useGameState } from "../../hooks/useGameState";
import { useBoard } from "../../hooks/useBoard";
import { useSound } from "../../hooks/useSound";
import { useTranslation } from "react-i18next";
import { Rotate3d, RotateCcw, RefreshCcw, Minus, Plus, ArrowUp, ArrowDown, RotateCw, Scan } from "lucide-react";
import { getAllCompletedRows } from "../../lib/game/scoring";
import { Cell } from "./Cell";
import { Stand } from "./Stand";
import type { Position } from "../../lib/types/board";
import { useEffect, useRef, useCallback, useState, type CSSProperties, lazy, Suspense } from "react";
import { useOrbit } from "./useOrbit";
const ModelView = lazy(() => import("./ModelView"));
const STAND_DROP = 3.3;

export function Board({ children }: React.PropsWithChildren) {
    const { game, placePiece, selectedColor } = useGameState();
    const { board, isValidCell } = useBoard();
    const { playSound } = useSound();
    const { t } = useTranslation();
    const orbit = useOrbit();
    const [legacy, setLegacy] = useState(false);
    const fallback = useCallback(() => setLegacy(true), []);
    const [flat, setFlat] = useState(false);
    const cellRefs = useRef<Record<string, HTMLButtonElement>>({});
    const focusedCellRef = useRef<Position | null>(null);

    const handleCellClick = useCallback(
        (position: Position) => {
            if (!game?.diceRoll) {
                return;
            }
            if (game.status !== "playing") {
                return;
            }
            if (!isValidCell(position)) {
                playSound("error");
                return;
            }
            playSound("place");
            // Pass selectedColor in 2-player mode, otherwise undefined
            const currentPlayer = game.players[game.currentPlayerIndex];
            const colorToUse = currentPlayer?.color2 ? selectedColor || undefined : undefined;
            placePiece(position, colorToUse);
        },
        [game, isValidCell, playSound, placePiece, selectedColor]
    );

    // Keyboard navigation for board cells
    useEffect(() => {
        if (!game || !board || game.status !== "playing" || !game.diceRoll) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (
                event.defaultPrevented ||
                (event.target instanceof HTMLElement && !!event.target.closest(".viewTools")) ||
                (event.target instanceof HTMLButtonElement && !event.target.closest(".model,.precision,[role=group]"))
            )
                return;
            if (
                event.target instanceof HTMLInputElement ||
                event.target instanceof HTMLTextAreaElement ||
                (event.target instanceof HTMLElement && event.target.isContentEditable)
            ) {
                return;
            }

            // Don't handle if a dialog is open
            const isDialogOpen = document.querySelector('[role="dialog"]') !== null;
            if (isDialogOpen) {
                return;
            }

            // Only handle arrow keys when board is active
            if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "].includes(event.key)) {
                return;
            }

            const currentPos = focusedCellRef.current || { row: 2, col: 2 }; // Default to center
            let newRow = currentPos.row;
            let newCol = currentPos.col;

            switch (event.key) {
                case "ArrowUp":
                    if (newRow > 0) newRow--;
                    event.preventDefault();
                    break;
                case "ArrowDown":
                    if (newRow < 4) newRow++;
                    event.preventDefault();
                    break;
                case "ArrowLeft":
                    if (newCol > 0) newCol--;
                    event.preventDefault();
                    break;
                case "ArrowRight":
                    if (newCol < 4) newCol++;
                    event.preventDefault();
                    break;
                case "Enter":
                case " ": {
                    // Place piece at current focused cell
                    const pos = focusedCellRef.current || { row: 2, col: 2 };
                    if (isValidCell(pos)) {
                        handleCellClick(pos);
                    }
                    event.preventDefault();
                    return;
                }
                default:
                    return;
            }

            const newPos: Position = { row: newRow, col: newCol };
            const cellKey = `${newRow}-${newCol}`;
            const cellElement = cellRefs.current[cellKey];

            if (cellElement) {
                focusedCellRef.current = newPos;
                cellElement.focus();
            }
        };

        globalThis.addEventListener("keydown", handleKeyDown);
        return () => {
            globalThis.removeEventListener("keydown", handleKeyDown);
        };
    }, [game, board, isValidCell, handleCellClick]);

    if (!game || !board) {
        return (
            <div className="text-center text-muted-foreground">
                <p>No board available</p>
            </div>
        );
    }

    const last = game.log[game.log.length - 1];
    const placement = game.diceRoll
        ? undefined
        : [...game.log].reverse().find((e) => e.type === "placement" && e.roundNumber === game.roundNumber);
    const spot = placement?.position;
    const lines = spot
        ? getAllCompletedRows(board).filter((line) =>
              line.positions.some((p) => p.row === spot.row && p.col === spot.col)
          )
        : [];
    const scored = (row: number, col: number) =>
        lines.some((line) => line.positions.some((p) => p.row === row && p.col === col));
    const points =
        placement && last?.type === "score"
            ? game.log.slice(game.log.indexOf(placement) + 1).reduce((sum, e) => sum + (e.points ?? 0), 0)
            : 0;
    const getRowLabel = (rowIndex: number): string => String.fromCodePoint(65 + rowIndex); // A-E
    const getColumnLabel = (colIndex: number): string => String(colIndex + 1);

    const floorLabel =
        "flex items-center justify-center font-display text-[max(12px,calc(var(--cell)*0.29))] font-bold text-foreground/85 [transform:translateZ(calc(var(--cell)*0.22))]";

    const cameraStyle: CSSProperties = { perspective: "calc(var(--cell) * 30)", perspectiveOrigin: "50% 45%" };
    const stageClass = "preserve-3d transition-transform duration-500 ease-out";
    const stageStyle: CSSProperties = {
        transform: `translate(calc(${orbit.view.x} * 100cqw),calc(${orbit.view.y} * 100cqh)) scale(${orbit.view.zoom}) translateY(calc(var(--cell) * -0.82)) rotateX(${orbit.view.tilt}deg) rotateZ(${orbit.view.spin}deg)`,
        transitionDuration: "0ms",
    };

    return (
        <section
            ref={orbit.surface}
            className="boardScene relative w-full overflow-hidden rounded-3xl"
            aria-label={t("board.title")}
            style={{
                background:
                    "radial-gradient(120% 90% at 50% 30%, hsl(40 60% 98%) 0%, hsl(38 40% 90%) 55%, hsl(34 30% 82%) 100%)",
            }}
        >
            {children}
            {points > 0 && (
                <strong key={last.id} className="reward">
                    +{points}
                </strong>
            )}
            <button className="flatSwitch" onClick={() => setFlat(!flat)}>
                {flat ? "3D" : "2D"}
            </button>
            {!flat && (
                <div className="viewTools">
                    {(
                        [
                            ["left", RotateCcw, () => orbit.adjust(20)],
                            ["right", RotateCw, () => orbit.adjust(-20)],
                            ["up", ArrowUp, () => orbit.adjust(0, 10)],
                            ["down", ArrowDown, () => orbit.adjust(0, -10)],
                            ["minus", Minus, () => orbit.adjust(0, 0, 1 / 1.15)],
                            ["plus", Plus, () => orbit.adjust(0, 0, 1.15)],
                            ["top", Scan, orbit.top],
                            ["resetView", RefreshCcw, orbit.reset],
                        ] as const
                    ).map(([key, Icon, action]) => (
                        <button key={key} title={t("board." + key)} aria-label={t("board." + key)} onClick={action}>
                            <Icon size={17} />
                            {key === "resetView" && <span>{t("board.resetView")}</span>}
                        </button>
                    ))}
                </div>
            )}
            {flat ? (
                <div className="precision">
                    {board.cells.flat().map((cell) => {
                        const { row, col, stack } = cell,
                            valid = isValidCell(cell);
                        const top = stack[stack.length - 1];
                        return (
                            <button
                                data-scored={scored(row, col)}
                                key={row * 5 + col}
                                ref={(el) => {
                                    if (el) cellRefs.current[row + "-" + col] = el;
                                }}
                                onFocus={() => {
                                    focusedCellRef.current = { row, col };
                                }}
                                disabled={!valid}
                                aria-label={t("board.cell", {
                                    row: row + 1,
                                    col: col + 1,
                                    level: cell.level,
                                    pieces: stack.length,
                                })}
                                onClick={() => handleCellClick({ row, col })}
                                style={
                                    top
                                        ? { backgroundColor: "var(--" + top.color + "-piece)", color: "#151536" }
                                        : undefined
                                }
                            >
                                <small>
                                    {String.fromCharCode(65 + row)}
                                    {col + 1}
                                </small>
                                {cell.level}
                                {top && <sup>×{stack.length}</sup>}
                            </button>
                        );
                    })}
                </div>
            ) : (
                <>
                    <div
                        className="orbitStage flex cursor-grab touch-none select-none items-center justify-center active:cursor-grabbing"
                        style={{ height: "100%", width: "100%" }}
                        {...orbit.handlers}
                    >
                        {!legacy ? (
                            <Suspense fallback={<span>{t("common.loading")}</span>}>
                                <ModelView board={board} view={orbit.view} fallback={fallback}>
                                    {board.cells.flat().map((cell) => {
                                        const { row, col, stack } = cell,
                                            valid = isValidCell(cell),
                                            key = row + "-" + col;
                                        return (
                                            <button
                                                key={key}
                                                data-scored={scored(row, col)}
                                                className={valid ? "cell-valid" : ""}
                                                ref={(el) => {
                                                    if (el) cellRefs.current[key] = el;
                                                }}
                                                onFocus={() => {
                                                    focusedCellRef.current = { row, col };
                                                }}
                                                disabled={!valid}
                                                aria-label={t("board.cell", {
                                                    row: row + 1,
                                                    col: col + 1,
                                                    level: cell.level,
                                                    pieces: stack.length,
                                                })}
                                                onClick={() => handleCellClick({ row, col })}
                                            >
                                                {stack.length ? (
                                                    stack.length > 1 ? (
                                                        <small>×{stack.length}</small>
                                                    ) : null
                                                ) : (
                                                    cell.level
                                                )}
                                            </button>
                                        );
                                    })}
                                </ModelView>
                            </Suspense>
                        ) : (
                            <div className="relative" style={cameraStyle}>
                                <div className={stageClass} style={{ ...stageStyle, position: "absolute", inset: 0 }}>
                                    <Stand drop={STAND_DROP} />
                                </div>
                                <div className={stageClass} style={stageStyle}>
                                    <div
                                        className="preserve-3d relative grid"
                                        role="group"
                                        aria-label={t("board.description")}
                                        style={{
                                            gridTemplateColumns:
                                                "calc(var(--cell) * 0.55) repeat(5,var(--cell)) calc(var(--cell) * 0.55)",
                                            gridTemplateRows:
                                                "calc(var(--cell) * 0.55) repeat(5,var(--cell)) calc(var(--cell) * 0.55)",
                                            gap: "calc(var(--cell) * 0.1)",
                                        }}
                                    >
                                        <span
                                            className={floorLabel}
                                            aria-label="Diagonal from top-left to bottom-right"
                                        >
                                            ↘
                                        </span>
                                        {[0, 1, 2, 3, 4].map((colIndex) => (
                                            <span
                                                key={`col-label-${colIndex}`}
                                                className={floorLabel}
                                                aria-label={`Column ${getColumnLabel(colIndex)}`}
                                            >
                                                {getColumnLabel(colIndex)}
                                            </span>
                                        ))}
                                        <span
                                            className={floorLabel}
                                            aria-label="Diagonal from top-right to bottom-left"
                                        >
                                            ↙
                                        </span>

                                        {board.cells.map((row, rowIndex) => {
                                            const rowLabel = getRowLabel(rowIndex);
                                            return (
                                                <div key={`row-${rowLabel}`} className="contents">
                                                    <span className={floorLabel} aria-label={`Row ${rowLabel}`}>
                                                        {rowLabel}
                                                    </span>
                                                    {row.map((cell, colIndex) => {
                                                        const position: Position = { row: rowIndex, col: colIndex };
                                                        const cellKey = `${rowIndex}-${colIndex}`;
                                                        return (
                                                            <Cell
                                                                key={cellKey}
                                                                scored={scored(rowIndex, colIndex)}
                                                                cell={cell}
                                                                view={orbit.view}
                                                                isValid={isValidCell(position)}
                                                                onClick={() => {
                                                                    focusedCellRef.current = position;
                                                                    handleCellClick(position);
                                                                }}
                                                                disabled={!game.diceRoll || game.status !== "playing"}
                                                                onFocus={() => {
                                                                    focusedCellRef.current = position;
                                                                }}
                                                                cellRef={(el) => {
                                                                    if (el) {
                                                                        cellRefs.current[cellKey] = el;
                                                                    } else {
                                                                        delete cellRefs.current[cellKey];
                                                                    }
                                                                }}
                                                            />
                                                        );
                                                    })}
                                                    <span aria-hidden="true" />
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}{" "}
                    </div>

                    <p className="pointer-events-none flex items-center justify-center gap-1.5 pb-3 text-xs font-semibold text-muted-foreground">
                        <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("board.dragToRotate")}
                    </p>
                </>
            )}
        </section>
    );
}

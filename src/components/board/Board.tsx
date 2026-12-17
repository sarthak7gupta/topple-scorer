import { useGameState } from "../../hooks/useGameState";
import { useBoard } from "../../hooks/useBoard";
import { useSound } from "../../hooks/useSound";
import { useTranslation } from "react-i18next";
import { Rotate3d, RotateCcw, RefreshCcw, Minus, Plus, ArrowUp, ArrowDown, RotateCw, Scan } from "lucide-react";
import { getAllCompletedRows } from "../../lib/game/scoring";
import { Cell } from "./Cell";
import { Stand } from "./Stand";
import type { Cell as BoardCell, Position } from "../../lib/types/board";
import { type KeyboardEvent, useRef, useCallback, useState, type CSSProperties, lazy, Suspense } from "react";
import { useOrbit } from "./useOrbit";
const ModelView = lazy(() => import("./ModelView"));
const STAND_DROP = 3.3;

export function Board({ children, freshMove = false }: React.PropsWithChildren<{ freshMove?: boolean }>) {
    const { game, placePiece, selectedColor } = useGameState();
    const { board, validCells, isValidCell } = useBoard();
    const { playSound } = useSound();
    const { t } = useTranslation();
    const orbit = useOrbit();
    const [legacy, setLegacy] = useState(false);
    const fallback = useCallback(() => setLegacy(true), []);
    const [flat, setFlat] = useState(false);
    const cellRefs = useRef<Record<string, HTMLButtonElement>>({});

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

    // Sparse rolls can have only diagonal neighbors. Search the whole half-plane.
    function navigate(event: KeyboardEvent<HTMLButtonElement>, from: Position) {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
        if (!horizontal && event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        event.preventDefault();
        const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
        let nearest: Position | undefined;
        let distance = Infinity;
        for (const cell of validCells) {
            const dx = cell.col - from.col;
            const dy = cell.row - from.row;
            if ((horizontal ? dx : dy) * direction <= 0) continue;
            const d = dx * dx + dy * dy;
            if (d < distance) {
                nearest = cell;
                distance = d;
            }
        }
        if (nearest) cellRefs.current[nearest.row + "-" + nearest.col]?.focus();
    }

    function cellProps(cell: BoardCell) {
        const { row, col, level, stack } = cell;
        const key = row + "-" + col;
        const valid = game?.status === "playing" && isValidCell(cell);
        return {
            ref: (el: HTMLButtonElement | null) => {
                if (el) cellRefs.current[key] = el;
                else delete cellRefs.current[key];
            },
            disabled: !valid,
            "aria-label":
                t("board.cell", { row: String.fromCharCode(65 + row), col: col + 1, level, pieces: stack.length }) +
                (valid ? t("board.validPlacement") : ""),
            onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => navigate(event, cell),
            onClick: () => handleCellClick({ row, col }),
        };
    }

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
        <section className="boardScene relative w-full overflow-hidden rounded-3xl" aria-label={t("new.boardLabel")}>
            {children}
            {freshMove && points > 0 && (
                <strong key={last.id} className="reward">
                    +{points}
                </strong>
            )}
            <button
                title={t("new.switchView", { view: flat ? "3D" : "2D" })}
                className="flatSwitch"
                onClick={() => setFlat(!flat)}
            >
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
                <div className="precision" role="group" aria-label={t("board.description")}>
                    {board.cells.flat().map((cell) => {
                        const { row, col, stack } = cell;
                        const top = stack[stack.length - 1];
                        return (
                            <button
                                data-scored={scored(row, col)}
                                key={row * 5 + col}
                                {...cellProps(cell)}
                                className="focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-black"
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
                        ref={orbit.surface}
                        role="group"
                        aria-label={t("board.description")}
                        {...orbit.handlers}
                    >
                        {!legacy ? (
                            <Suspense fallback={<span>{t("common.loading")}</span>}>
                                <ModelView board={board} view={orbit.view} fallback={fallback}>
                                    {board.cells.flat().map((cell) => {
                                        const { row, col, stack } = cell;
                                        const props = cellProps(cell);
                                        return (
                                            <button
                                                key={row * 5 + col}
                                                data-scored={scored(row, col)}
                                                className={props.disabled ? "" : "cell-valid"}
                                                {...props}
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
                                        style={{
                                            gridTemplateColumns:
                                                "calc(var(--cell) * 0.55) repeat(5,var(--cell)) calc(var(--cell) * 0.55)",
                                            gridTemplateRows:
                                                "calc(var(--cell) * 0.55) repeat(5,var(--cell)) calc(var(--cell) * 0.55)",
                                            gap: "calc(var(--cell) * 0.1)",
                                        }}
                                    >
                                        <span className={floorLabel} aria-hidden="true">
                                            ↘
                                        </span>
                                        {[0, 1, 2, 3, 4].map((colIndex) => (
                                            <span
                                                key={`col-label-${colIndex}`}
                                                className={floorLabel}
                                                aria-hidden="true"
                                            >
                                                {getColumnLabel(colIndex)}
                                            </span>
                                        ))}
                                        <span className={floorLabel} aria-hidden="true">
                                            ↙
                                        </span>

                                        {board.cells.map((row, rowIndex) => {
                                            const rowLabel = getRowLabel(rowIndex);
                                            return (
                                                <div key={`row-${rowLabel}`} className="contents">
                                                    <span className={floorLabel} aria-hidden="true">
                                                        {rowLabel}
                                                    </span>
                                                    {row.map((cell, colIndex) => {
                                                        const props = cellProps(cell);
                                                        return (
                                                            <Cell
                                                                key={colIndex}
                                                                scored={scored(rowIndex, colIndex)}
                                                                cell={cell}
                                                                view={orbit.view}
                                                                isValid={!props.disabled}
                                                                onClick={props.onClick}
                                                                disabled={!game.diceRoll || game.status !== "playing"}
                                                                onKeyDown={props.onKeyDown}
                                                                label={props["aria-label"]}
                                                                cellRef={props.ref}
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

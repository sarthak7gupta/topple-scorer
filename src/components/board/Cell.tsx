import { useTranslation } from "react-i18next";
import type { Cell as CellType } from "../../lib/types/board";
import { Cylinder } from "./Cylinder";
import { PieceStack, type BoardView } from "./PieceStack";

interface CellProps {
    readonly cell: CellType;
    readonly scored?: boolean;
    readonly isValid: boolean;
    readonly onClick: () => void;
    readonly disabled?: boolean;
    readonly onFocus?: () => void;
    readonly cellRef?: (el: HTMLButtonElement | null) => void;
    /** Current camera angle, so pieces can face the viewer. */
    readonly view: BoardView;
}

/** Sizes are relative to the cell size (--cell) set on the board. */
// Half the cell pitch (cell + gap), so neighboring cups touch like one molded tray without cutting into each other.
const CUP_RADIUS = "calc(var(--cell) * 0.545)";
const TRAY_THICKNESS = "calc(var(--cell) * 0.22)";
const LEVEL_STEP = "calc(var(--cell) * 0.17)";
const MAX_LEVEL = 5;

/** The tower peaks in the middle: level 1 (center) is tallest, level 5 (corners) lowest. */
const cupHeight = (level: number) => `calc(${TRAY_THICKNESS} + ${LEVEL_STEP} * ${MAX_LEVEL - level})`;

export function Cell({ scored, cell, isValid, onClick, disabled, onFocus, cellRef, view }: CellProps) {
    const { t } = useTranslation();
    const isPlayable = isValid && !disabled;
    // After a roll, cells the roll does not allow are dimmed so the playable ones stand out.
    const isDimmed = !disabled && !isValid;

    const handleClick = () => {
        if (isPlayable) {
            onClick();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if ((e.key === "Enter" || e.key === " ") && isPlayable) {
            e.preventDefault();
            onClick();
        }
    };

    const levelColor = `var(--level-${cell.level})`;
    const faceColor = isDimmed ? `color-mix(in srgb, ${levelColor}, #6d7391 32%)` : levelColor;

    return (
        // Opacity, overflow and filters would flatten the 3D children, so states are shown with color only.
        <button
            type="button"
            ref={cellRef}
            onClick={handleClick}
            onFocus={onFocus}
            onKeyDown={handleKeyDown}
            disabled={disabled || !isValid}
            className={`group preserve-3d relative aspect-square w-full border-0 bg-transparent p-0 outline-none ${
                isPlayable ? "cursor-pointer" : "cursor-default"
            }`}
            aria-label={
                t("board.cell", {
                    row: cell.row + 1,
                    col: cell.col + 1,
                    level: cell.level,
                    pieces: cell.stack.length,
                }) + (isPlayable ? t("board.validPlacement") : "")
            }
            tabIndex={isPlayable ? 0 : -1}
            aria-disabled={disabled || !isValid}
        >
            <Cylinder
                radius={CUP_RADIUS}
                height={cupHeight(cell.level)}
                color={faceColor}
                top={`radial-gradient(circle at 40% 30%, color-mix(in srgb, ${faceColor}, white 18%), ${faceColor} 70%)`}
                topClassName={
                    scored
                        ? "scored"
                        : isPlayable
                          ? "cell-valid group-focus-visible:outline group-focus-visible:outline-4 group-focus-visible:outline-offset-2 group-focus-visible:outline-white"
                          : undefined
                }
                topStyle={{
                    // A rounded lip: light catches the near rim, shadow falls on the far one.
                    boxShadow:
                        "inset 0 -2px 2px rgb(255 255 255 / 0.28), inset 0 2px 3px rgb(5 10 36 / 0.25), inset 0 0 0 1px rgb(255 255 255 / 0.12)",
                }}
                above={<PieceStack pieces={cell.stack} view={view} />}
            >
                {/* The shallow cup pieces sit in */}
                <div
                    className="absolute inset-[13%] rounded-full"
                    style={{
                        background: `color-mix(in srgb, ${faceColor}, #050a24 18%)`,
                        boxShadow: `inset 0 3px 5px rgb(0 0 0 / 0.35), 0 1px 0 color-mix(in srgb, ${faceColor}, white 25%)`,
                    }}
                />
                {/* Level numeral, molded into the cup like on the physical tower */}
                <span
                    className="absolute left-1/2 top-[30%] -translate-x-1/2 font-display text-[max(14px,calc(var(--cell)*0.34))] font-bold leading-none text-white"
                    style={{ textShadow: "0 -1px 0 rgb(0 0 0 / 0.4)" }}
                >
                    {cell.level}
                </span>
                {cell.stack.length > 1 && (
                    <span className="absolute bottom-[16%] left-1/2 -translate-x-1/2 font-display text-[calc(var(--cell)*0.17)] font-bold leading-none text-white">
                        ×{cell.stack.length}
                    </span>
                )}
            </Cylinder>
        </button>
    );
}

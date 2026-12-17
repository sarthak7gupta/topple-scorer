import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";

/** Pip cells (row, col on a 3x3 grid) for each face value. */
const PIPS: Record<number, Array<[number, number]>> = {
    1: [[2, 2]],
    2: [
        [1, 1],
        [3, 3],
    ],
    3: [
        [1, 1],
        [2, 2],
        [3, 3],
    ],
    4: [
        [1, 1],
        [1, 3],
        [3, 1],
        [3, 3],
    ],
    5: [
        [1, 1],
        [1, 3],
        [2, 2],
        [3, 1],
        [3, 3],
    ],
    6: [
        [1, 1],
        [1, 3],
        [2, 1],
        [2, 3],
        [3, 1],
        [3, 3],
    ],
};

/** Where each face sits on the cube (opposite faces sum to 7, like a real die). */
const FACE_PLACEMENT: Record<number, string> = {
    1: "rotateY(0deg)",
    6: "rotateY(180deg)",
    3: "rotateY(90deg)",
    4: "rotateY(-90deg)",
    5: "rotateX(90deg)",
    2: "rotateX(-90deg)",
};

/** Cube rotation (x, y degrees) that points each result straight up (-Y). */
const TOP_FACE: Record<number, [number, number]> = {
    1: [90, 0],
    6: [90, 180],
    3: [90, -90],
    4: [90, 90],
    5: [0, 0],
    2: [180, 0],
};

function Face({ value, size }: Readonly<{ value: number; size: number }>) {
    return (
        <div
            className="die-face absolute inset-0 grid grid-cols-3 grid-rows-3 rounded-[6%] p-[14%]"
            style={
                {
                    transform: `${FACE_PLACEMENT[value]} translateZ(${size / 2}px)`,
                    backfaceVisibility: "hidden",
                    transformStyle: "preserve-3d",
                    "--corner-depth": `${-size * 0.03}px`,
                    background: "radial-gradient(circle at 30% 25%, #ffffff 0%, #fbf6ee 55%, #ece3d4 100%)",
                    boxShadow: "inset 0 -3px 9px rgb(75 50 25 / 0.10)",
                } as React.CSSProperties
            }
        >
            {PIPS[value].map(([row, col]) => (
                <span
                    key={`${row}-${col}`}
                    className="m-auto h-[62%] w-[62%] rounded-full"
                    style={{
                        gridRow: row,
                        gridColumn: col,
                        background: value === 1 ? "hsl(var(--destructive))" : "hsl(var(--foreground))",
                        boxShadow: "inset 0 2px 2px rgb(0 0 0 / 0.45), 0 1px 0 rgb(255 255 255 / 0.8)",
                    }}
                />
            ))}
        </div>
    );
}

interface Dice3DProps {
    /** Face to land on once rolling stops. */
    readonly value: number;
    readonly isRolling: boolean;
    readonly size?: number;
}

/**
 * A CSS 3D die. While rolling it tumbles; when rolling stops it settles on
 * `value`. Whole turns accumulate across rolls so every change animates forward.
 */
export function Dice3D({ value, isRolling, size = 88 }: Dice3DProps) {
    const { t } = useTranslation();
    const [rolls, setRolls] = useState(0);

    useEffect(() => {
        if (isRolling) {
            setRolls((count) => count + 1);
        }
    }, [isRolling]);

    const base = rolls * 720;
    const [faceX, faceY] = TOP_FACE[value] ?? TOP_FACE[1];
    const transform = isRolling
        ? `rotateX(${base + 400}deg) rotateY(${base + 560}deg) rotateZ(120deg)`
        : `rotateX(${base + 720 + faceX}deg) rotateY(${base + 720 + faceY}deg) rotateZ(0deg)`;

    return (
        <div
            className="die relative"
            style={{ width: size, height: size + size * 0.25 }}
            role="img"
            aria-label={t("new.diceLabel", { value })}
        >
            {/* Shadow on the table */}
            <div
                className="absolute left-1/2 rounded-[50%] bg-[hsl(248_30%_20%/0.3)] blur-md transition-transform duration-500"
                style={{
                    width: size * 0.9,
                    height: size * 0.22,
                    bottom: 0,
                    transform: `translateX(-50%) scale(${isRolling ? 0.7 : 1})`,
                }}
            />
            <div className="die-orientation preserve-3d absolute left-0 top-0" style={{ width: size, height: size }}>
                <div
                    className="preserve-3d absolute inset-0"
                    style={{
                        transform,
                        transition: isRolling
                            ? "transform 950ms cubic-bezier(0.25, 0.6, 0.35, 1)"
                            : "transform 600ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                    }}
                >
                    {[1, 2, 3, 4, 5, 6].map((face) => (
                        <Face key={face} value={face} size={size} />
                    ))}
                </div>
            </div>
        </div>
    );
}

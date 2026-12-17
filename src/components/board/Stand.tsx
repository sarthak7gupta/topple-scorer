import type { CSSProperties, ReactNode } from "react";
import { Cuboid } from "./Cuboid";

const cell = (units: number) => `calc(var(--cell) * ${units})`;
const shade = (amount: number) =>
    amount >= 0
        ? `color-mix(in srgb, var(--tower), white ${amount}%)`
        : `color-mix(in srgb, var(--tower), #050a24 ${-amount}%)`;

interface ContourSolidProps {
    /** Number of contour layers; more layers make a smoother curve. */
    readonly layers: number;
    /** Height of the solid, in cells. */
    readonly height: number;
    /** Width of the rounded square at relative height u (0 bottom, 1 top), in cells. */
    readonly widthAt: (u: number) => number;
    /** Corner radius as a fraction of the width. */
    readonly roundness?: number;
    /** Background of the top layer; defaults to the side tone. */
    readonly top?: string;
    readonly topStyle?: CSSProperties;
    readonly children?: ReactNode;
}

/**
 * A curved solid built from stacked rounded-square contours, like a terrain
 * model. Parallel layers never intersect, so the browser always sorts them
 * correctly, and the stepped edges read as one smooth curve.
 */
function ContourSolid({ layers, height, widthAt, roundness = 0.26, top, topStyle, children }: ContourSolidProps) {
    return (
        <div className="preserve-3d absolute left-1/2 top-1/2 h-0 w-0">
            {Array.from({ length: layers }, (_, index) => {
                const u = index / (layers - 1);
                const width = widthAt(u);
                const isTop = index === layers - 1;
                return (
                    <div
                        key={index}
                        className="absolute"
                        style={{
                            width: cell(width),
                            height: cell(width),
                            left: cell(-width / 2),
                            top: cell(-width / 2),
                            borderRadius: cell(width * roundness),
                            transform: `translateZ(${cell(height * u)})`,
                            // Lit from the viewer's lower left; lower layers sit a little deeper in shadow.
                            background:
                                isTop && top
                                    ? top
                                    : `linear-gradient(to top right, ${shade(14 - (1 - u) * 10)}, ${shade(-8 - (1 - u) * 14)} 70%)`,
                            ...(isTop ? topStyle : undefined),
                        }}
                    >
                        {isTop && children}
                    </div>
                );
            })}
        </div>
    );
}

/** Lifts its children to a height above the stand's floor. */
function At({ z, children }: Readonly<{ z: string; children: ReactNode }>) {
    return (
        <div className="preserve-3d absolute left-0 top-0" style={{ transform: `translateZ(${z})` }}>
            {children}
        </div>
    );
}

// Proportions in cells, from the floor up.
const FOOT_HEIGHT = 0.3;
const COLLAR_HEIGHT = 0.24;
const CAP_HEIGHT = 0.4;
const STEM_WIDTH = 0.36;

interface StandProps {
    /** Distance from the floor to the underside of the tray, in cells. */
    readonly drop: number;
}

/**
 * The tower's stand, modeled on the physical game: a rounded-square foot with
 * gently flared sides and a shallow dish, a flared socket, a slim square stem,
 * and a cap that widens into the underside of the tray. Rendered in its own
 * layer under the tray; its origin is the center of the tray's underside.
 */
export function Stand({ drop }: StandProps) {
    const stemBottom = FOOT_HEIGHT + COLLAR_HEIGHT;
    const stemHeight = drop - stemBottom - CAP_HEIGHT;

    return (
        <div className="preserve-3d absolute left-1/2 top-1/2 h-0 w-0" aria-hidden="true">
            <At z={cell(-drop)}>
                {/* Cast shadow on the table */}
                <div
                    className="absolute rounded-[34%] bg-[hsl(230_40%_15%/0.45)] blur-xl"
                    style={{ width: cell(4.2), height: cell(4.2), left: cell(-2.1), top: cell(-2.1) }}
                />
                {/* Foot: wide flare at the floor, curving up to a dished top */}
                <ContourSolid
                    layers={18}
                    height={FOOT_HEIGHT}
                    widthAt={(u) => 2.85 + 0.75 * (1 - u) ** 1.8}
                    top={`linear-gradient(to top right, ${shade(16)}, ${shade(-6)})`}
                >
                    <div
                        className="absolute inset-[9%] rounded-[24%]"
                        style={{
                            background: `radial-gradient(circle at 40% 60%, ${shade(2)}, ${shade(-14)})`,
                            boxShadow: `inset 0 4px 10px rgb(5 10 36 / 0.35), 0 1px 0 ${shade(25)}`,
                        }}
                    />
                </ContourSolid>
            </At>
            {/* Socket: flares from the dish into the stem */}
            <At z={cell(-drop + FOOT_HEIGHT)}>
                <ContourSolid
                    layers={12}
                    height={COLLAR_HEIGHT}
                    roundness={0.2}
                    widthAt={(u) => STEM_WIDTH + 0.55 * (1 - u) ** 2.4}
                />
            </At>
            {/* Stem */}
            <At z={cell(-drop + stemBottom)}>
                <div
                    className="preserve-3d absolute"
                    style={{
                        width: cell(STEM_WIDTH),
                        height: cell(STEM_WIDTH),
                        left: cell(-STEM_WIDTH / 2),
                        top: cell(-STEM_WIDTH / 2),
                    }}
                >
                    <Cuboid depth={cell(stemHeight)} side="var(--tower)" top="var(--tower)" />
                </div>
            </At>
            {/* Cap: widens smoothly into the underside of the tray */}
            <At z={`calc(${cell(-CAP_HEIGHT)} - 1px)`}>
                <ContourSolid
                    layers={14}
                    height={CAP_HEIGHT}
                    roundness={0.3}
                    widthAt={(u) => STEM_WIDTH + 1.1 * u ** 2.2}
                />
            </At>
        </div>
    );
}

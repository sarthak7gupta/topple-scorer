import type { Piece } from "../../lib/types/game";

export interface BoardView {
    /** Board tilt in degrees: 0 looks straight down, 90 looks from the side. */
    readonly tilt: number;
    /** Board spin in degrees around its vertical axis. */
    readonly spin: number;
}

interface PieceStackProps {
    readonly pieces: Piece[];
    readonly view: BoardView;
}

/*
 * Pieces are shaped like the real ones: a round brim with a peg on top. Each
 * piece's hollow underside fits over the peg below, so a stack rises by one
 * brim per piece and only the top peg shows.
 *
 * Every piece is a flat sprite that turns to face the camera and is drawn as a
 * shaded cylinder for the current viewing angle. Real faceted cylinders stacked
 * in cups produce too many intersecting planes for the browser to sort.
 *
 * Units below are hundredths of a cell (--cell = 100).
 */
const BRIM_R = 33;
const BRIM_H = 8;
const PEG_R = 11;
const PEG_H = 16;
const STACK_STEP = 9;
const SPRITE_W = BRIM_R * 2 + 4;

const cell = (units: number) => `calc(var(--cell) * ${units / 100})`;

interface CylinderPathProps {
    readonly r: number;
    readonly bottom: number;
    readonly top: number;
    readonly squash: number;
    readonly rise: number;
    readonly sideFill: string;
    readonly topFill: string;
    readonly rim: string;
}

/** A cylinder seen at an angle: a side band and a top ellipse. */
function CylinderShape({ r, bottom, top, squash, rise, sideFill, topFill, rim }: CylinderPathProps) {
    const ry = r * squash;
    const yBottom = -bottom * rise;
    const yTop = -top * rise;
    return (
        <>
            <path
                d={`M ${-r} ${yTop} L ${-r} ${yBottom} A ${r} ${ry} 0 0 0 ${r} ${yBottom} L ${r} ${yTop} Z`}
                fill={sideFill}
            />
            <ellipse cx={0} cy={yTop} rx={r} ry={ry} fill={topFill} strokeWidth={1.2} style={{ stroke: rim }} />
        </>
    );
}

function PieceSprite({
    color,
    id,
    withPeg,
    view,
}: Readonly<{ color: string; id: string; withPeg: boolean; view: BoardView }>) {
    const tilt = (view.tilt * Math.PI) / 180;
    const squash = Math.cos(tilt); // how round the top looks
    const rise = Math.sin(tilt); // how tall vertical edges look
    const topZ = withPeg ? BRIM_H + PEG_H : BRIM_H;
    const above = topZ * rise + (withPeg ? PEG_R : BRIM_R) * squash;
    const below = BRIM_R * squash;
    const height = above + below + 2;

    const safeId = id.replaceAll(/[^a-zA-Z0-9_-]/g, "");
    const side = `piece-side-${safeId}`;
    const lit = `piece-lit-${safeId}`;
    const dark = `color-mix(in srgb, ${color}, black 38%)`;

    return (
        <div
            className="animate-piece-place absolute"
            style={{
                width: cell(SPRITE_W),
                height: cell(height),
                left: cell(-SPRITE_W / 2),
                // The sprite's bottom edge is the front of the brim, one radius toward the camera.
                top: cell(-height),
                transformOrigin: "50% 100%",
                transform: `rotateZ(${-view.spin}deg) translateY(${cell(BRIM_R)}) rotateX(${-view.tilt}deg)`,
            }}
        >
            <svg
                viewBox={`${-SPRITE_W / 2} ${-above - 1} ${SPRITE_W} ${height}`}
                className="h-full w-full overflow-visible"
                aria-hidden="true"
            >
                <defs>
                    <linearGradient id={side} x1="0" x2="1">
                        <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${color}, black 8%)` }} />
                        <stop offset="0.35" style={{ stopColor: `color-mix(in srgb, ${color}, white 12%)` }} />
                        <stop offset="1" style={{ stopColor: dark }} />
                    </linearGradient>
                    <radialGradient id={lit} cx="0.38" cy="0.3" r="0.8">
                        <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${color}, white 45%)` }} />
                        <stop offset="0.55" style={{ stopColor: color }} />
                        <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${color}, black 12%)` }} />
                    </radialGradient>
                </defs>
                <CylinderShape
                    r={BRIM_R}
                    bottom={0}
                    top={BRIM_H}
                    squash={squash}
                    rise={rise}
                    sideFill={`url(#${side})`}
                    topFill={`url(#${lit})`}
                    rim={`color-mix(in srgb, ${color}, black 18%)`}
                />
                {withPeg && (
                    <CylinderShape
                        r={PEG_R}
                        bottom={BRIM_H}
                        top={BRIM_H + PEG_H}
                        squash={squash}
                        rise={rise}
                        sideFill={`url(#${side})`}
                        topFill={`url(#${lit})`}
                        rim={`color-mix(in srgb, ${color}, black 18%)`}
                    />
                )}
            </svg>
        </div>
    );
}

/** The stack of pieces sitting in a cup, bottom piece first. */
export function PieceStack({ pieces, view }: PieceStackProps) {
    if (pieces.length === 0) {
        return null;
    }

    return (
        <div className="preserve-3d absolute left-1/2 top-1/2 h-0 w-0">
            {/* Contact shadow in the cup */}
            <div
                className="absolute rounded-full bg-black/40 blur-[3px]"
                style={{
                    width: cell(BRIM_R * 2.1),
                    height: cell(BRIM_R * 2.1),
                    left: cell(-BRIM_R * 1.05),
                    top: cell(-BRIM_R * 1.05),
                    transform: "translateZ(0.5px)",
                }}
            />
            {pieces.map((piece, index) => (
                <div
                    key={piece.id}
                    className="preserve-3d absolute left-0 top-0"
                    style={{ transform: `translateZ(calc(${cell(STACK_STEP)} * ${index} + 1px))` }}
                    title={`${piece.color} piece`}
                >
                    <PieceSprite
                        id={piece.id}
                        color={`var(--${piece.color}-piece)`}
                        withPeg={index === pieces.length - 1}
                        view={view}
                    />
                </div>
            ))}
        </div>
    );
}

import type { CSSProperties, ReactNode } from "react";

interface CylinderProps {
    /** Radius as a CSS length. */
    readonly radius: string;
    /** Height above the base, as a CSS length. */
    readonly height: string;
    /** Base color of the curved side; each facet is shaded from it. */
    readonly color: string;
    /** Background of the top disc (any CSS background). Defaults to `color`. */
    readonly top?: string;
    /** Facets used to approximate the curved side. */
    readonly sides?: number;
    readonly topClassName?: string;
    readonly topStyle?: CSSProperties;
    /** Flat decoration painted onto the top disc (flattened into it, so it never flickers). */
    readonly children?: ReactNode;
    /** 3D content standing on the top disc, such as a peg or a stack of pieces. */
    readonly above?: ReactNode;
}

/** A square box around the axis, sized to the cylinder's diameter. */
const discBox = (radius: string): CSSProperties => ({
    width: `calc(${radius} * 2)`,
    height: `calc(${radius} * 2)`,
    left: `calc(${radius} * -1)`,
    top: `calc(${radius} * -1)`,
});

/** Light comes from the viewer's lower left; facets facing away get darker. */
const LIGHT_ANGLE = 45;

/** Plastic shading for a side facing `angle`: soft diffuse light plus a narrow highlight. */
function surfaceTone(color: string, angle: number): string {
    const facing = Math.cos(((angle - LIGHT_ANGLE) * Math.PI) / 180);
    const light = 0.85 * facing + 0.35 * Math.max(0, facing) ** 14;
    return light > 0.7
        ? `color-mix(in srgb, ${color}, white ${Math.round((light - 0.7) * 55)}%)`
        : `color-mix(in srgb, ${color}, #050a24 ${Math.round((0.7 - light) * 26)}%)`;
}

/**
 * A CSS 3D cylinder standing on its parent's center point and rising toward
 * the viewer. The side is a ring of flat facets; the top is a disc. The parent
 * must use `transform-style: preserve-3d`.
 */
export function Cylinder({
    radius,
    height,
    color,
    top,
    sides = 28,
    topClassName,
    topStyle,
    children,
    above,
}: CylinderProps) {
    const step = 360 / sides;
    // Facets are a hair wider than the polygon edge so no seams show between them.
    const facetWidth = `calc(${radius} * ${2 * Math.tan(Math.PI / sides) + 0.03})`;
    const apothem = `calc(${radius} * ${Math.cos(Math.PI / sides)})`;

    return (
        <div className="preserve-3d absolute left-1/2 top-1/2 h-0 w-0" aria-hidden="true">
            {Array.from({ length: sides }, (_, index) => {
                const angle = index * step;
                // Shade each facet from its left edge to its right edge, so the light
                // rolls smoothly around the curve instead of stepping facet by facet.
                const left = surfaceTone(color, angle + step / 2);
                const right = surfaceTone(color, angle - step / 2);
                return (
                    <div
                        key={angle}
                        style={{
                            position: "absolute",
                            width: facetWidth,
                            height,
                            left: `calc(${facetWidth} / -2)`,
                            top: `calc(${height} * -1)`,
                            transformOrigin: "50% 100%",
                            transform: `rotateZ(${angle}deg) translateY(${apothem}) rotateX(-90deg)`,
                            backfaceVisibility: "hidden",
                            background: `linear-gradient(to bottom, transparent 40%, rgb(5 10 36 / 0.18)), linear-gradient(to right, ${left}, ${right})`,
                        }}
                    />
                );
            })}
            <div
                className={`absolute rounded-full ${topClassName ?? ""}`}
                style={{
                    ...discBox(radius),
                    transform: `translateZ(${height})`,
                    background: top ?? color,
                    ...topStyle,
                }}
            >
                {children}
            </div>
            {above && (
                <div
                    className="preserve-3d absolute"
                    style={{ ...discBox(radius), transform: `translateZ(${height})` }}
                >
                    {above}
                </div>
            )}
        </div>
    );
}

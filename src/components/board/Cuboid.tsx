import type { CSSProperties, ReactNode } from "react";

interface CuboidProps {
    /** Height of the box above its footprint, as a CSS length. */
    readonly depth: string;
    /** Background of the top face (any CSS background). */
    readonly top: string;
    /** Base color of the four sides; each side is shaded from it. */
    readonly side: string;
    readonly topClassName?: string;
    readonly topStyle?: CSSProperties;
    /** Content laid on the top face (it lives in the same 3D space). */
    readonly children?: ReactNode;
}

const shade = (color: string, amount: number) => `color-mix(in srgb, ${color}, #08131a ${amount}%)`;

const faceBase: CSSProperties = {
    position: "absolute",
    backfaceVisibility: "hidden",
};

/**
 * A CSS 3D box that fills its positioned parent's footprint and rises `depth`
 * toward the viewer. The parent must use `transform-style: preserve-3d`.
 */
export function Cuboid({ depth, top, side, topClassName, topStyle, children }: CuboidProps) {
    return (
        <div className="preserve-3d absolute inset-0" aria-hidden="true">
            {/* North */}
            <div
                style={{
                    ...faceBase,
                    left: 0,
                    right: 0,
                    top: 0,
                    height: depth,
                    transformOrigin: "top",
                    transform: "rotateX(90deg)",
                    background: shade(side, 10),
                }}
            />
            {/* South */}
            <div
                style={{
                    ...faceBase,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: depth,
                    transformOrigin: "bottom",
                    transform: "rotateX(-90deg)",
                    background: `linear-gradient(to bottom, ${shade(side, 22)}, ${shade(side, 38)})`,
                }}
            />
            {/* East */}
            <div
                style={{
                    ...faceBase,
                    top: 0,
                    bottom: 0,
                    right: 0,
                    width: depth,
                    transformOrigin: "right",
                    transform: "rotateY(90deg)",
                    background: `linear-gradient(to left, ${shade(side, 30)}, ${shade(side, 46)})`,
                }}
            />
            {/* West */}
            <div
                style={{
                    ...faceBase,
                    top: 0,
                    bottom: 0,
                    left: 0,
                    width: depth,
                    transformOrigin: "left",
                    transform: "rotateY(-90deg)",
                    background: shade(side, 6),
                }}
            />
            {/* Top */}
            <div
                className={`preserve-3d ${topClassName ?? ""}`}
                style={{
                    ...faceBase,
                    inset: 0,
                    transform: `translateZ(${depth})`,
                    background: top,
                    ...topStyle,
                }}
            >
                {children}
            </div>
        </div>
    );
}

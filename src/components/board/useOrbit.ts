import { useRef, useState, useEffect, type PointerEvent, type MouseEvent } from "react";

const home = { tilt: 53, spin: -24, zoom: 1, x: 0, y: 0 };
export type View = typeof home;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
type Point = { x: number; y: number };
function span([a, b]: Point[]) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

export function useOrbit() {
    const [view, setView] = useState(home);
    const surface = useRef<HTMLDivElement>(null);
    const pointers = useRef(new Map<number, Point>());
    const moved = useRef(false);
    function adjust(spin = 0, tilt = 0, scale = 1, dx = 0, dy = 0) {
        setView((v) => ({
            spin: v.spin + spin,
            x: clamp(v.x + dx, -0.48, 0.48),
            y: clamp(v.y + dy, -0.48, 0.48),
            tilt: clamp(v.tilt + tilt, 0, 80),
            zoom: clamp(v.zoom * scale, 0.65, 2.1),
        }));
    }
    useEffect(() => {
        const node = surface.current;
        if (!node) return;
        function wheel(e: WheelEvent) {
            if (!node?.querySelector(".orbitStage")) return;
            e.preventDefault();
            adjust(0, 0, Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.035 : 0.0016)));
        }
        node.addEventListener("wheel", wheel, { passive: false });
        return () => node.removeEventListener("wheel", wheel);
    }, []);
    function down(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return;
        const points = pointers.current;
        moved.current = points.size > 0;
        points.set(e.pointerId, { x: e.clientX, y: e.clientY });
        // Keep initial taps targeted at the cup until a gesture starts.
        if (points.size > 1) for (const id of points.keys()) e.currentTarget.setPointerCapture(id);
    }
    function move(e: PointerEvent<HTMLDivElement>) {
        const points = pointers.current,
            prev = points.get(e.pointerId);
        if (!prev) return;
        const dx = e.clientX - prev.x,
            dy = e.clientY - prev.y;
        if (!moved.current && Math.hypot(dx, dy) < 6) return;
        if (!moved.current) e.currentTarget.setPointerCapture(e.pointerId);
        moved.current = true;
        const before = [...points.values()];
        points.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (points.size === 2) {
            const stage = e.currentTarget;
            adjust(
                0,
                0,
                span([...points.values()]) / Math.max(1, span(before)),
                dx / (stage.clientWidth * 2),
                dy / (stage.clientHeight * 2)
            );
        } else if (points.size === 1 && e.shiftKey) {
            adjust(0, 0, 1, dx / e.currentTarget.clientWidth, dy / e.currentTarget.clientHeight);
        } else if (points.size === 1) {
            // Positive spin moves the near rim left. Follow the finger instead.
            adjust(-dx * 0.48, -dy * 0.35);
        }
    }
    function end(e: PointerEvent<HTMLDivElement>) {
        pointers.current.delete(e.pointerId);
    }
    function click(e: MouseEvent) {
        if (moved.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
        }
    }
    return {
        surface,
        view,
        adjust,
        reset: () => setView(home),
        top: () => setView({ ...home, spin: 0, tilt: 0 }),
        handlers: {
            onPointerDown: down,
            onPointerMove: move,
            onPointerUp: end,
            onPointerCancel: end,
            onLostPointerCapture: (e: PointerEvent<HTMLDivElement>) => {
                if (e.target === e.currentTarget) end(e);
            },
            onClickCapture: click,
            onPointerLeave: (e: PointerEvent<HTMLDivElement>) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) end(e);
            },
        },
    };
}

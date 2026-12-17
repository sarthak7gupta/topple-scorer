import { useLayoutEffect, useRef } from "react";
import type { Board } from "../../lib/types/board";
import type { View } from "./useOrbit";
import { createModel } from "./model";

export default function ModelView({
    board,
    view,
    fallback,
    children,
}: {
    board: Board;
    view: View;
    fallback: () => void;
    children: React.ReactNode;
}) {
    const ref = useRef<HTMLCanvasElement>(null);
    const model = useRef<ReturnType<typeof createModel>>();
    const initial = useRef(board);
    const redraw = useRef(() => {});
    useLayoutEffect(() => {
        const canvas = ref.current!;
        try {
            model.current = createModel(canvas, initial.current);
        } catch {
            fallback();
            return;
        }
        canvas.addEventListener("webglcontextlost", fallback);
        const observer = new ResizeObserver(() => redraw.current());
        observer.observe(canvas);
        return () => {
            observer.disconnect();
            canvas.removeEventListener("webglcontextlost", fallback);
            model.current?.dispose();
        };
    }, [fallback]);
    useLayoutEffect(() => {
        const canvas = ref.current!;
        redraw.current = () =>
            model.current?.draw(board, view, Array.from(canvas.parentElement!.querySelectorAll("button")));
        redraw.current();
    });
    return (
        <div className="model">
            <canvas aria-hidden="true" ref={ref} />
            {children}
        </div>
    );
}

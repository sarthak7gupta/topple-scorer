import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import "../../src/i18n/config";
import { Board } from "../../src/components/board/Board";
import { useOrbit } from "../../src/components/board/useOrbit";
import { createEmptyBoard } from "../../src/lib/game/board";

const placePiece = vi.fn();
let game = {
    board: createEmptyBoard(),
    status: "playing",
    diceRoll: 1,
    currentPlayerIndex: 0,
    players: [{}],
    roundNumber: 1,
    log: [
        { id: "p", type: "placement", roundNumber: 1, position: { row: 0, col: 0 } },
        { id: "s", type: "score", roundNumber: 1, points: 3 },
    ],
};
vi.mock("../../src/hooks/useGameState", () => ({ useGameState: () => ({ game, placePiece }) }));
vi.mock("../../src/hooks/useSound", () => ({ useSound: () => ({ playSound: vi.fn() }) }));
vi.mock("../../src/components/board/ModelView", () => ({
    default: ({ children }: React.PropsWithChildren) => <div className="model">{children}</div>,
}));

beforeEach(() => {
    game.diceRoll = 1;
    placePiece.mockClear();
});

it.each(["3D", "2D"])("reaches every valid %s cell and activates only the focused button", async (mode) => {
    const user = userEvent.setup();
    const { rerender } = render(<Board />);
    const toggle = screen.getByRole("button", { name: "2D" });
    expect(toggle).toHaveAccessibleDescription("Switch to 2D view");
    if (mode === "2D") await user.click(toggle);
    await screen.findByRole("button", { name: /row C, column 3/ });
    toggle.focus();
    expect(fireEvent.keyDown(toggle, { key: "ArrowRight" })).toBe(true);
    expect(toggle).toHaveFocus();
    expect(fireEvent.keyDown(document.body, { key: "Enter" })).toBe(true);
    expect(placePiece).not.toHaveBeenCalled();
    for (const roll of [1, 2, 3, 4, 5, 6]) {
        game = { ...game, diceRoll: roll };
        rerender(<Board />);
        const cells = screen.getByRole("group").querySelectorAll("button:enabled");
        expect(cells).toHaveLength([1, 4, 8, 8, 4, 25][roll - 1]);
        const reached = new Set<Element>([cells[0]]);
        for (const cell of reached) {
            for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) {
                (cell as HTMLButtonElement).focus();
                fireEvent.keyDown(cell, { key });
                reached.add(document.activeElement!);
            }
        }
        expect([...reached]).toEqual(expect.arrayContaining([...cells]));
    }
    screen.getByRole("button", { name: /row A, column 2/ }).focus();
    await user.keyboard("{ArrowDown}{Enter} ");
    expect(placePiece).toHaveBeenCalledTimes(2);
    expect(placePiece).toHaveBeenCalledWith({ row: 1, col: 1 }, undefined);
});

it("shows rewards only for fresh placements and restores wheel zoom after a view change", async () => {
    game.diceRoll = 0;
    const { rerender } = render(<Board />);
    expect(screen.queryByText("+3")).toBeNull();
    rerender(<Board freshMove />);
    expect(screen.getByText("+3")).toBeVisible();
    rerender(<Board freshMove={false} />);
    expect(screen.queryByText("+3")).toBeNull();
    const wheel = () => fireEvent.wheel(screen.getByRole("group"), { deltaY: 10, cancelable: true });
    expect(wheel()).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "2D" }));
    expect(wheel()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "3D" }));
    expect(wheel()).toBe(false);
    await screen.findByRole("button", { name: /row A, column 1/ });
});

it("drops expired pointers during drag and pinch capture", () => {
    const { result } = renderHook(useOrbit);
    const { onPointerDown, onPointerMove } = result.current.handlers;
    const setPointerCapture = vi.fn((id: number) => {
        if (id === 1) throw new DOMException("expired", "NotFoundError");
    });
    const pointer = (pointerId: number, clientX = 0) =>
        ({
            pointerId,
            button: 0,
            clientX,
            clientY: 0,
            currentTarget: { setPointerCapture },
        }) as unknown as React.PointerEvent<HTMLDivElement>;
    onPointerDown(pointer(1));
    onPointerMove(pointer(1, 10));
    onPointerMove(pointer(1, 20));
    expect(setPointerCapture).toHaveBeenCalledTimes(1);
    onPointerDown(pointer(1));
    onPointerDown(pointer(2));
    expect(setPointerCapture).toHaveBeenLastCalledWith(2);
});

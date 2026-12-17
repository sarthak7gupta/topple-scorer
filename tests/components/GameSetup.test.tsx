import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { GameSetup } from "../../src/components/game/GameSetup";
import i18n from "../../src/i18n/config";

const setupGame = vi.fn();
vi.mock("../../src/hooks/useGameState", () => ({ useGameState: () => ({ setupGame }) }));

beforeEach(async () => {
    localStorage.clear();
    setupGame.mockClear();
    await i18n.changeLanguage("es");
});

it("rejects unsafe goals and blank names in the selected language and clears errors on edit", () => {
    render(<GameSetup />);
    const goal = screen.getByRole("spinbutton");
    const name = screen.getAllByRole("textbox")[0];
    fireEvent.change(goal, { target: { value: "9007199254740992" } });
    fireEvent.change(name, { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: i18n.t("setup.startGame") }));
    expect(setupGame).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Introduce un número entero");
    expect(screen.getByRole("alert")).toHaveTextContent("Introduce un nombre");
    fireEvent.change(name, { target: { value: "Ana" } });
    expect(screen.queryByRole("alert")).toBeNull();
});

it("ignores malformed drops and accepts the player drag payload", () => {
    render(<GameSetup />);
    const [first, second] = screen.getAllByRole("textbox") as HTMLInputElement[];
    const original = first.value;
    for (const value of ["", " ", "0.0", "-1", "3", "0x0", "abc"]) {
        fireEvent.drop(second, { dataTransfer: { getData: () => value } });
        expect(first.value).toBe(original);
    }
    const data = new Map<string, string>();
    const dataTransfer = { setData: data.set.bind(data), getData: data.get.bind(data) };
    fireEvent.dragStart(first, { dataTransfer });
    fireEvent.drop(second, { dataTransfer });
    expect(second.value).toBe(original);
});

it("announces tutorial steps, closes with Escape and restores focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<GameSetup />);
    const trigger = screen.getByRole("button", { name: i18n.t("setup.showTutorial") });
    await user.click(trigger);
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(
        expect.stringContaining(i18n.t("tutorial.welcome.content"))
    );
    expect(screen.getByRole("button", { name: i18n.t("common.close") })).toBeVisible();
    await user.click(screen.getByRole("button", { name: i18n.t("tutorial.next") }));
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(
        expect.stringContaining(i18n.t("tutorial.setup.content"))
    );
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(screen.queryByRole("dialog")).toBeNull();
});

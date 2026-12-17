import { test, expect, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function setup(page: Page, mode: string, count = 3, goal = 3) {
    await page.goto("./");
    await button(page, "Begin setup").click();
    await expect(page).toHaveURL(/\/app$/);
    await button(page, mode).click();
    if (count !== 3) {
        await page.getByRole("combobox", { name: "Number of Players" }).click();
        await page.getByRole("option", { name: count + " Players" }).click();
    }
    await page.getByLabel("Victory Points").fill(String(goal));
    await page.locator("#player-0-name").fill("Alex");
    await button(page, "Start Game").click();
}
test("home and scorer support direct links and browser history", async ({ page }) => {
    await page.goto("./app");
    await expect(button(page, "Start Game")).toBeVisible();
    await button(page, "Previous").click();
    await expect(page).toHaveURL("./");
    await button(page, "Begin setup").click();
    await page.goBack();
    await expect(button(page, "Begin setup")).toBeVisible();
    await page.goForward();
    await expect(button(page, "Start Game")).toBeVisible();
});

for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1440, 900],
]) {
    test("physical game at " + width + "×" + height, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await setup(page, "Real dice");
        await button(page, "Alex").click();
        await button(page, "6").click();
        // Raised cups overlap the tray. Check the visible faces, not the roots at tray height.
        for (const selector of [".cell-valid", ".precision button"]) {
            if (selector === ".precision button") await button(page, "2D").click();
            await expect(page.locator(selector)).toHaveCount(25);
            const reachable = await page.locator(selector).evaluateAll(
                (cells) =>
                    cells.filter((cell) => {
                        const box = cell.getBoundingClientRect();
                        return (
                            document
                                .elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
                                ?.closest("button") === cell.closest("button")
                        );
                    }).length
            );
            expect(reachable).toBe(25);
        }
        await expect(page.locator(".precision button:enabled")).toHaveCount(25);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
        await expect(button(page, "Topple")).toBeInViewport({ ratio: 1 });
        await page.locator(".precision button").first().click();
        await button(page, "Undo").click();
        await expect(page.locator(".rolled")).toBeVisible();
        await button(page, "Redo").click();
        await expect(page.locator(".controls h1")).toContainText("Player 2");
        await page.reload();
        await expect(page.locator(".controls h1")).toContainText("Player 2");
        await page.goto("./");
        await expect(page.locator(".home")).toBeVisible();
        await expect(page.locator(".controls")).toHaveCount(0);
        await button(page, "Resume Game").click();
        await expect(page.locator(".controls h1")).toContainText("Player 2");
        await button(page, "Topple").click();
        await page.locator("select").selectOption("1");
        await button(page, "Confirm").click();
        await expect(page.locator(".results h1")).toContainText("Alex");
        await expect(page.locator(".podium")).toContainText("-10");
        await button(page, "Play again").click();
        await button(page, "Alex").click();
        await expect(page.locator(".strip strong")).toHaveText(["0", "0", "0"]);
    });
}
test("two players can roll and place on a 3D cup", async ({ page }) => {
    await setup(page, "App dice", 2);
    await button(page, "Roll Dice for All Players").click();
    await button(page, "Roll Dice").click();
    await expect(page.locator(".controls .choices button")).toHaveCount(2);
    await page.locator(".cell-valid").first().click();
    await expect(page.locator(".strip")).toContainText("23 pieces");
    await button(page, "Game Log").click();
    await expect(page.getByRole("log")).toContainText("placed a piece");
});
test("automatic scoring carries totals between rounds and exports results", async ({ page }) => {
    await setup(page, "Real dice", 4, 6);
    await button(page, "Alex").click();
    for (let round = 1; round <= 2; round++) {
        await button(page, "Topple").click();
        await page.locator("select").selectOption("1");
        await button(page, "Confirm").click();
        if (round === 1) await button(page, "Start New Round").click();
    }
    await expect(page.locator(".results h1")).toContainText("Alex");
    await page.goto("./");
    await button(page, "View Results").click();
    await expect(page.locator("tbody tr")).toHaveCount(2);
    await page.evaluate(() => Object.defineProperty(navigator, "canShare", { value: () => false }));
    const download = page.waitForEvent("download");
    await button(page, "Share results").click();
    expect((await download).suggestedFilename()).toBe("topple.png");
    await button(page, "Start New Game").click();
    await expect(page).toHaveURL("./");
    await page.reload();
    await expect(button(page, "Begin setup")).toBeVisible();
});
test("a completed row scores and a topple ends the round", async ({ page }) => {
    await setup(page, "Real dice");
    await button(page, "Alex").click();
    await button(page, "2D").click();
    for (let i = 0; i < 5; i++) {
        await button(page, "6").click();
        await page.locator(".precision button").nth(i).click();
    }
    await expect(page.locator(".feedback")).toContainText("Completed");
    await expect(page.locator(".strip strong").nth(1)).toHaveText("5");
    await button(page, "Undo").click();
    await button(page, "Redo").click();
    await expect(page.locator(".reward,.feedback")).toHaveCount(0);
    await page.reload();
    await expect(page.locator(".strip strong").nth(1)).toHaveText("5");
    await expect(page.locator(".reward,.feedback")).toHaveCount(0);
    await button(page, "Topple").click();
    await page.locator("select").selectOption("2");
    await button(page, "Confirm").click();
    await expect(page.locator(".results h1")).toContainText("Player 2");
});
test("drag follows the near edge, zoom and reset never place a piece", async ({ page }) => {
    await setup(page, "Real dice");
    await button(page, "Alex").click();
    await button(page, "6").click();
    const near = page.locator(".cell-valid").nth(22);
    await expect(near).toBeVisible();
    const box = async () => {
        const b = (await near.boundingBox())!;
        return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width };
    };
    const start = await box();
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 40, start.y, { steps: 6 });
    await page.mouse.up();
    expect((await box()).x).toBeGreaterThan(start.x + 8);
    await page.mouse.wheel(0, -140);
    await expect.poll(async () => (await box()).w).toBeGreaterThan(start.w);
    await button(page, "Top view").click();
    await expect
        .poll(async () =>
            Math.abs(
                (await box()).x -
                    ((await page.locator(".boardScene").boundingBox())!.x +
                        (await page.locator(".boardScene").boundingBox())!.width / 2)
            )
        )
        .toBeLessThan(2);
    await button(page, "Reset view").click();
    await expect.poll(async () => (await box()).x).toBeCloseTo(start.x, 0);
    await expect(page.locator(".cell-valid")).toHaveCount(25);
});

test("two fingers zoom and pan without recording a turn", async ({ browser }) => {
    const context = await browser.newContext({
        hasTouch: true,
        viewport: { width: 390, height: 844 },
        baseURL: test.info().project.use.baseURL,
    });
    try {
        const page = await context.newPage();
        await setup(page, "Real dice");
        await button(page, "Alex").tap();
        await button(page, "6").tap();
        const cup = page.locator(".cell-valid").nth(12);
        await expect(cup).toBeVisible();
        const box = async () => (await cup.boundingBox())!;
        const initial = await box();
        const client = await context.newCDPSession(page);
        const touch = async (type: "touchStart" | "touchMove" | "touchEnd", xs: number[]) =>
            client.send("Input.dispatchTouchEvent", { type, touchPoints: xs.map((x, id) => ({ id, x, y: 400 })) });
        await touch("touchStart", [140, 240]);
        await touch("touchMove", [116, 264]);
        await expect.poll(async () => (await box()).width).toBeGreaterThan(initial.width * 1.25);
        const zoomed = await box();
        await touch("touchMove", [150, 298]);
        await touch("touchEnd", []);
        await expect.poll(async () => (await box()).x).toBeGreaterThan(zoomed.x + 14);
        await expect(page.locator(".cell-valid")).toHaveCount(25);
        await button(page, "Reset view").tap();
        await cup.tap();
        await expect(page.locator(".controls h1")).toContainText("Player 2");
    } finally {
        await context.close();
    }
});

test("a retired mode resumes with automatic scoring and preserves scores", async ({ page }) => {
    await setup(page, "Real dice");
    await button(page, "Alex").click();
    await page.evaluate(() => {
        for (const key of ["topple-game-config", "topple-game-state"]) {
            const saved = JSON.parse(localStorage.getItem(key)!);
            saved.mode = "quick";
            if (key === "topple-game-state") saved.players[0].score = 2;
            localStorage.setItem(key, JSON.stringify(saved));
        }
    });
    await page.reload();
    await expect(page.locator(".strip strong").first()).toHaveText("2");
    await button(page, "Roll Dice").click();
    await page.locator(".cell-valid").first().click();
    await expect(page.locator(".controls h1")).toContainText("Player 2");
});

test("App Dice tumbles on consecutive turns and lands before placement", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setup(page, "App dice");
    await button(page, "Roll Dice for All Players").click();
    await expect(button(page, "Roll Dice")).toBeVisible({ timeout: 15000 });
    for (const key of ["click", "Space"]) {
        if (key === "click") await button(page, "Roll Dice").click();
        else {
            await expect(button(page, "Roll Dice")).toBeEnabled();
            // Space activates focused buttons, so test the global shortcut off the board.
            await page.locator(".controls h1").click();
            await page.keyboard.press(key);
        }
        const die = page.locator(".turn-toss .die-orientation");
        await expect(die).toBeVisible();
        expect(await die.evaluate((el) => getComputedStyle(el).animationName)).toBe("toss-spin");
        const result = await page.locator(".turn-toss [role=img]").getAttribute("aria-label");
        await expect(page.locator(".cell-valid")).toHaveCount(0);
        await expect(page.locator("#app-roll")).toBeDisabled();
        await expect(page.locator(".rolled [role=img]")).toHaveAttribute("aria-label", result!);
        await page.locator(".cell-valid").first().click();
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await button(page, "Roll Dice").click();
    await expect(page.locator(".turn-toss")).toHaveCount(0);
    await expect(page.locator(".rolled")).toBeVisible();
});

test("each die result faces up and is the most visible face", async ({ page }) => {
    await setup(page, "Real dice");
    await button(page, "Alex").click();
    for (let result = 1; result <= 6; result++) {
        await button(page, String(result)).click();
        const faces = await page.locator(".rolled .die-orientation").evaluate((camera) => {
            const cube = camera.firstElementChild!;
            const matrix = (element: Element) => new DOMMatrix(getComputedStyle(element).transform);
            return Array.from(cube.children, (face) => {
                const normal = matrix(cube)
                    .multiply(matrix(face))
                    .transformPoint(new DOMPoint(0, 0, 1, 0));
                return {
                    pips: face.childElementCount,
                    up: -normal.y,
                    visible: matrix(camera).transformPoint(normal).z,
                };
            });
        });
        expect(faces.find((face) => face.pips === result)?.up).toBeCloseTo(1);
        const [top, left, right] = faces.sort((a, b) => b.visible - a.visible);
        expect(top.pips).toBe(result);
        expect(left.visible).toBeCloseTo(right.visible, 4);
        expect(right.visible).toBeGreaterThan(0.35);
        await expect(page.locator(".rolled .die")).toHaveCSS("perspective", "none");
        await button(page, "Undo").click();
    }
});

test("undo during a topple cancels the fall and cannot rewind the opening roll", async ({ page }) => {
    await setup(page, "Real dice");
    await button(page, "Alex").click();
    await expect(button(page, "Undo")).toBeDisabled();
    await button(page, "6").click();
    await button(page, "Topple").click();
    await button(page, "Confirm").click();
    await page.keyboard.press("Control+z");
    await expect(button(page, "Redo")).toBeEnabled();
    await page.waitForTimeout(550);
    await expect(button(page, "Undo")).toBeDisabled();
    await expect(page.locator(".strip strong")).toHaveText(["0", "0", "0"]);
    await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("storage restrictions and corrupt saves still permit setup", async ({ page }) => {
    await page.goto("./");
    await page.evaluate(() => {
        localStorage.setItem("topple-game-state", JSON.stringify({ players: [], board: {} }));
        localStorage.setItem("topple-game-config", JSON.stringify({ players: "invalid" }));
    });
    await page.reload();
    await button(page, "Begin setup").click();
    await expect(button(page, "Start Game")).toBeVisible();
    await page.addInitScript(() =>
        Object.defineProperty(window, "localStorage", {
            get() {
                throw new DOMException("Disabled", "SecurityError");
            },
        })
    );
    await setup(page, "Real dice");
    await button(page, "Alex").click();
    await expect(button(page, "6")).toBeVisible();
});

test("tied leaders share the win and profiles are updated once", async ({ page }) => {
    await setup(page, "Real dice");
    await button(page, "Alex").click();
    await page.evaluate(() => {
        const game = JSON.parse(localStorage.getItem("topple-game-state")!);
        game.status = "gameEnd";
        game.players.forEach((p: { score: number }, i: number) => (p.score = i < 2 ? 6 : 4));
        localStorage.setItem("topple-game-state", JSON.stringify(game));
    });
    await page.reload();
    await expect(page.locator(".results h1")).toHaveText("Alex, Player 2 tied for first place");
    await page.reload();
    await expect(page.locator(".results")).toContainText("Player 2 · 1 / 1");
    await expect(page.locator(".results")).toContainText("Alex · 1 / 1");
    await expect(page.locator(".results")).toContainText("Player 3 · 1 / 0");
});

test("opening ties announce a reroll for the tied players only", async ({ page }) => {
    await setup(page, "App dice");
    await page.evaluate(() => {
        const rolls = [5, 5, 1, 0, 4];
        const original = crypto.getRandomValues.bind(crypto);
        Object.defineProperty(crypto, "getRandomValues", {
            value: (values: Uint32Array) => {
                if (values instanceof Uint32Array && values.length === 1 && rolls.length) {
                    values[0] = rolls.shift()!;
                    return values;
                }
                return original(values);
            },
        });
    });
    await expect(page.locator("button.starter")).toHaveCount(0);
    await button(page, "Roll Dice for All Players").click();
    await expect(page.getByRole("status")).toHaveText("Tie. Rolling again.");
    await expect(page.locator(".starter .die")).toHaveCount(2);
    await expect(page.locator(".controls h1")).toContainText("Player 2");
    await expect(button(page, "Undo")).toBeDisabled();
});

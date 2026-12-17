# Topple Scorer

[Open Topple Scorer](https://topple-scorer.sarthak7gupta.com/) · [Go straight to the scorer](https://topple-scorer.sarthak7gupta.com/app/)

Topple Scorer keeps score for 2–4 people playing **Funskool Topple** around a physical board. Tap the matching spot on the digital board after each move. The app tracks the colors in every stack, checks intersecting rows and adds up the points for you.

## Play a round

1. Choose **Begin setup**, enter the players in seating order, assign colors and set a victory point target. In a two-player game, each player controls two colors.
2. Choose **Real dice** to enter your rolls or **App dice** to roll on screen. With app dice, the highest opening roll goes first and tied players reroll.
3. On your turn, roll and place a piece on the physical board. Select the same spot on the screen. The app highlights valid spaces. A six lets you play anywhere.
4. Drag to rotate the 3D board, pinch or scroll to zoom, or switch to **2D** for an overhead view. Open **Game Log** to check how a move scored.
5. If the tower falls, choose **Topple** and select the player who caused it. The round also ends when everyone runs out of pieces. Scores carry forward until someone reaches the target at the end of a round.

Return to the home page and choose **Resume Game** to continue. After the game, **View Results** opens the final standings. You can share or download the results as a PNG.

## How the app calculates points

A single move can score for more than one row and a tall stack. Rows run horizontally, vertically or diagonally. In a two-player game, only the color played on that turn counts toward placement bonuses.

| Move                                                            | Points                                                                                   |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Complete a row of five occupied spaces                          | 3 plus 1 for each stack topped by your played color, including the piece you just placed |
| Add to an already complete row                                  | 1 for each stack in that row topped by your played color                                 |
| Place the fourth or later piece on a stack                      | 1 for each piece of your played color anywhere in that stack                             |
| Cause a topple                                                  | −10 for the player responsible and +3 for the preceding player in turn order             |
| Play the last piece without a topple in a round with dice rolls | −3 for the player who placed it                                                          |

For example, completing a row with your color on top of three stacks earns 6 points. If the move also adds a fourth piece to a stack containing two of your color after placement, you earn another 2 points.

In a two-player game, topple adjustments go to each affected player’s most recently played color in the round. Before their first move, the app uses their primary color. If players tie for the highest score at or above the target, they share the win.

## Saves and offline play

Games and preferences live in the current browser's local storage. There is no account or server-side database. Use the same browser, device and site address to resume a game. Clearing site data removes the save.

On HTTPS, the production service worker caches the app after the first successful visit so you can reopen it offline. The interface supports English, Spanish, French and German.

## Development

Use Node.js 22 and pnpm 9. From a terminal, run

```sh
git clone https://github.com/sarthak7gupta/topple-scorer.git
cd topple-scorer
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:5173](http://localhost:5173/) or the URL printed by Vite. The landing page lives at `/` and the scorer at `/app`.

| Area              | Technology                                                    |
| ----------------- | ------------------------------------------------------------- |
| Interface         | React 18, TypeScript, Tailwind CSS, Radix UI and Lucide       |
| Board and dice    | Three.js with WebGL, a 2D fallback and CSS 3D dice animations |
| Game state        | React Context, useReducer and localStorage                    |
| Translation       | i18next and react-i18next                                     |
| Build and hosting | Vite, GitHub Actions for CI and GitHub Pages for hosting      |

The [game engine](src/lib/game/) handles scoring, turns and rounds. The [board components](src/components/board/) handle rendering and gestures. The [game screens](src/components/game/) connect both through [GameContext](src/contexts/GameContext.tsx).

### Checks and production preview

```sh
pnpm lint
pnpm format:check
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
pnpm preview
```

Vitest and React Testing Library cover game logic and components. Playwright exercises complete games across phone, tablet and desktop layouts. The production build includes a static entry for direct links to `/app/` and a service worker for offline use.

## License

[MIT](LICENSE). Fredoka and Nunito are distributed under their respective [Fredoka](public/fredoka-license.txt) and [Nunito](public/nunito-license.txt) font licenses.

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vitejs.dev/config/
export default defineConfig({
    base: process.env.VITE_BASE_PATH || "/",
    plugins: [
        react(),
        {
            name: "topple-offline",
            apply: "build",
            enforce: "post",
            generateBundle(_, bundle) {
                // Static hosts such as GitHub Pages need an entry for direct scorer links.
                const index = bundle["index.html"];
                if (index?.type === "asset") {
                    this.emitFile({ type: "asset", fileName: "app/index.html", source: index.source });
                }
                const files = [
                    "./",
                    "index.html",
                    "manifest.webmanifest",
                    "topple-192.png",
                    "topple-512.png",
                    ...Object.keys(bundle).filter((name) => /\.(css|js|woff2|webp)$/.test(name)),
                ];
                const worker = readFileSync(new URL("./offline-worker.js", import.meta.url), "utf8");
                const hash = createHash("sha256")
                    .update(files.join())
                    .update(worker)
                    .update(readFileSync("index.html"));
                for (const file of files.slice(2, 5)) hash.update(readFileSync("public/" + file));
                this.emitFile({
                    type: "asset",
                    fileName: "sw.js",
                    source: worker
                        .replace("__FILES__", JSON.stringify(files))
                        .replace("__VERSION__", JSON.stringify(hash.digest("hex"))),
                });
            },
        },
    ],
    resolve: {
        alias: {
            "@": new URL("./src", import.meta.url).pathname,
        },
    },
    build: {
        outDir: "dist",
        sourcemap: true,
    },
});

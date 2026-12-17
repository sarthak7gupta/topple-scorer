import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./i18n/config";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <App />
    </StrictMode>
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
    navigator.serviceWorker
        .register(import.meta.env.BASE_URL + "sw.js")
        .catch((error) => console.warn("Offline setup failed", error));
}

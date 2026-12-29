import "@fontsource/rozha-one/latin-400.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import { createRoot } from "react-dom/client";
import { App } from "./app.tsx";
import "./style.css";

createRoot(document.getElementById("root")!).render(<App />);

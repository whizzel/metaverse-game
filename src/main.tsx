import { createRoot } from "react-dom/client";
import "@fontsource/rozha-one/latin-400.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "./ui/style.css";
import { App } from "./ui/app.tsx";

createRoot(document.getElementById("root")!).render(<App />);

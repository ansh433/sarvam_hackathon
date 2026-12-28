import "@fontsource/baloo-2/500.css";
import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/khand/700.css";
import "@fontsource/modak/400.css";
import "./styles/base.css";
import "./styles/screens.css";
import "./styles/boards.css";
import { createRoot } from "react-dom/client";
import { ORNAMENT_CSS_VARIABLES } from "../art/ornament.ts";
import { App } from "./App.tsx";

for (const [name, value] of Object.entries(ORNAMENT_CSS_VARIABLES)) document.documentElement.style.setProperty(name, value);

createRoot(document.getElementById("app")!).render(<App />);

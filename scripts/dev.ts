import { spawn } from "node:child_process";

/** Runs the game server and the Vite page server together. Stopping one stops both. */
const commands = [
  ["node", "--watch", "src/server/main.ts"],
  ["npx", "vite"],
];

const children = commands.map(([command, ...args]) => spawn(command!, args, { stdio: "inherit" }));
for (const child of children) {
  child.on("exit", () => {
    for (const other of children) other.kill();
  });
}

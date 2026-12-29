import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
const child = spawn(process.execPath, ["apps/api/dist/main.js"], {
  stdio: "inherit",
});
try {
  for (let i = 0; i < 40; i++) {
    if (child.exitCode !== null) throw Error("API arrêtée");
    try {
      if ((await fetch("http://localhost:3100/api/v1/health")).ok) break;
    } catch {
      /* démarrage */
    }
    await sleep(500);
  }
  await import("../../tests/api.mjs");
} finally {
  child.kill();
}

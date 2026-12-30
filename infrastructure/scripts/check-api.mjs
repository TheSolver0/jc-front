import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
const port = process.env.JC_TEST_PORT || "3100";
if (!/^\d{1,5}$/.test(port)) throw Error("Port de test invalide");
process.env.JC_TEST_API = "http://localhost:" + port + "/api";
const child = spawn(process.execPath, ["apps/api/dist/main.js"], {
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: port,
    DATABASE_URL: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
  },
});
try {
  for (let i = 0; i < 40; i++) {
    if (child.exitCode !== null) throw Error("API arrêtée");
    try {
      if ((await fetch(process.env.JC_TEST_API + "/v1/health")).ok) break;
    } catch {
      /* démarrage */
    }
    await sleep(500);
  }
  await import("../../tests/api.mjs");
  const checks = {
    "--rooms": "check-rooms.cjs",
    "--matches": "check-matches.cjs",
    "--social": "check-social.cjs",
    "--product": "check-product.cjs",
    "--realtime": "check-realtime.cjs",
  };
  const flag = Object.keys(checks).find((name) => process.argv.includes(name));
  const script = flag ? checks[flag] : "check-recovery.cjs";
  const verification = spawn(process.execPath, ["apps/api/scripts/" + script], {
    stdio: "inherit",
  });
  await new Promise((resolve, reject) => {
    verification.once("error", reject);
    verification.once("exit", (code) =>
      code === 0 ? resolve() : reject(Error("Recette API échouée : " + script)),
    );
  });
} finally {
  child.kill();
}

/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Génère /sw.js au build : le template public-sw est complété avec
 * la liste exacte des fichiers émis et une version dérivée de leur contenu.
 * Aucune dépendance (pas de Workbox) : le comportement reste lisible.
 */
function serviceWorkerPlugin(): Plugin {
  return {
    name: "jc-service-worker",
    apply: "build",
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter(
        (f) => !f.endsWith(".map") && f !== "sw.js",
      );
      const staticPublic = [
        "manifest.webmanifest",
        "icons/icon-192.png",
        "icons/icon-512.png",
        "icons/icon-maskable-512.png",
        "icons/apple-touch-icon.png",
        "icons/icon.svg",
        // Décors de la cinématique et portrait d'HÉLIOS (≈145 Ko au total).
        // Les images de référence (tutoriel, entraînement, mission 1 et 13) ne sont pas utilisées.
        "assets/cinematics/helios_portrait.webp",
        "assets/cinematics/intro_city_night.webp",
        "assets/cinematics/intro_operations_room.webp",
        "assets/cinematics/intro_helios_briefing.webp",
        "assets/cinematics/intro_cipher_terminal.webp",
      ];
      const precache = [
        "./",
        ...files.filter((f) => !f.includes("eye1600") && !f.endsWith(".mp3")),
        ...staticPublic,
      ];
      const hash = createHash("sha256");
      for (const f of files) {
        const chunk = bundle[f];
        hash.update(f);
        hash.update(chunk.type === "chunk" ? chunk.code : String(chunk.source));
      }
      for (const f of staticPublic)
        hash.update(readFileSync(resolve(__dirname, "public", f)));
      const version = hash.digest("hex").slice(0, 12);
      const template = readFileSync(
        resolve(__dirname, "src/pwa/sw-template.js"),
        "utf8",
      );
      const source = template
        .replace("__JC_VERSION__", version)
        .replace("__JC_PRECACHE__", JSON.stringify(precache));
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}

const pkg = JSON.parse(
  readFileSync(resolve(__dirname, "package.json"), "utf8"),
) as { version: string };

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [react(), serviceWorkerPlugin()],
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 700,
  },
  test: {
    environment: "jsdom",
    globals: false,
    include: ["src/**/*.test.{ts,tsx}"],
  },
});

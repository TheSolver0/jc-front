/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_INTRO?: "paper" | "classic";
  readonly VITE_API_MODE?: "local" | "http";
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __APP_VERSION__: string;

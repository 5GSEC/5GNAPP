/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend base URL; defaults to http://localhost:8080 (see src/config.js). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

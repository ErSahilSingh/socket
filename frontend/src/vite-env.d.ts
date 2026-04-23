/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Empty or unset = same-origin (Vite dev proxy to backend). Set for direct API e.g. http://localhost:3001 */
  readonly VITE_BACKEND_URL?: string;
  readonly VITE_APP_NAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

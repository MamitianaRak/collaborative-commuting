/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_GOOGLE_MAPS_API_KEY: string;
  readonly VITE_OSRM_BASE_URL?: string;
  readonly VITE_ORS_DIRECTIONS_URL?: string;
  readonly VITE_ORS_API_KEY?: string;
  readonly VITE_ROUTING_PROVIDER?: "auto" | "ors" | "osrm";
  readonly VITE_PEER_HOST?: string;
  readonly VITE_PEER_PORT?: string;
  readonly VITE_PEER_PATH?: string;
  readonly VITE_PEER_SECURE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

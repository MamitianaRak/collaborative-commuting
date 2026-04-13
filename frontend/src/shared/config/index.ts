interface Config {
  apiUrl: string;
  googleMapsApiKey: string;
  osrmBaseUrl: string;
  orsDirectionsUrl: string;
  orsApiKey: string;
  routingProvider: "auto" | "ors" | "osrm";
}

const config: Config = {
  apiUrl: import.meta.env.VITE_API_URL || "/api",
  googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
  osrmBaseUrl:
    import.meta.env.VITE_OSRM_BASE_URL ||
    "https://router.project-osrm.org/route/v1/driving",
  orsDirectionsUrl:
    import.meta.env.VITE_ORS_DIRECTIONS_URL ||
    "https://api.openrouteservice.org/v2/directions/driving-car",
  orsApiKey: import.meta.env.VITE_ORS_API_KEY || "",
  routingProvider:
    (import.meta.env.VITE_ROUTING_PROVIDER as "auto" | "ors" | "osrm") ||
    "auto",
};

export default config;

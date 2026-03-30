interface Config {
  apiUrl: string;
  googleMapsApiKey: string;
}

const config: Config = {
  apiUrl: import.meta.env.VITE_API_URL || "/api",
  googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
};

export default config;

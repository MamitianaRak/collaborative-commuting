import Constants from "expo-constants";

const extra = Constants.expoConfig?.extra ?? {};

export const API_CONFIG = {
  BASE_URL: extra.apiUrl as string,
  TIMEOUT: extra.apiTimeout as number,
  PEER_HOST: extra.peerHost as string,
  PEER_PORT: extra.peerPort as number,
};

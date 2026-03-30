import Constants from 'expo-constants';

const getDevServerIp = (): string | null => {
  const debuggerHost = Constants.expoGoConfig?.debuggerHost;
  if (debuggerHost) {
    return debuggerHost.split(':')[0];
  }
  return null;
};

const getBaseUrl = (): string => {
  // Production: use env variable
  const envUrl = Constants.expoConfig?.extra?.apiUrl;
  if (envUrl && envUrl !== 'http://localhost:5000/api') {
    return envUrl;
  }

  // Dev: auto-detect IP from Expo debugger
  if (__DEV__) {
    const ip = getDevServerIp();
    if (ip) {
      return `http://${ip}:5000/api`;
    }
  }

  // Fallback
  return 'http://localhost:5000/api';
};

const extra = Constants.expoConfig?.extra ?? {};

export const API_CONFIG = {
  BASE_URL: getBaseUrl(),
  TIMEOUT: (extra.apiTimeout as number) || 10000,
  PEER_HOST: getDevServerIp() || (extra.peerHost as string) || 'localhost',
  PEER_PORT: (extra.peerPort as number) || 5000,
};

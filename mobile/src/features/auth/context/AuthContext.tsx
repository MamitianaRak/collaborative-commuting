import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { authService } from '../services/auth.service';
import { pushNotificationsService } from '../../notifications/services/push-notifications.service';
import type { LoginCredentials, RegisterData } from '../zod-schemas/auth.schemas';
import type { AuthState } from '../types/auth.types';

interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updatedFields: Partial<AuthState['user']>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
  });

  const checkAuthStatus = useCallback(async () => {
    try {
      const [token, user] = await Promise.all([
        authService.getToken(),
        authService.getStoredUser(),
      ]);

      if (token && user) {
        setAuthState({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
        });
        pushNotificationsService.syncToken().catch(() => undefined);
      } else {
        setAuthState((prev) => ({ ...prev, isLoading: false }));
      }
    } catch {
      setAuthState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const login = async (credentials: LoginCredentials): Promise<void> => {
    const response = await authService.login(credentials);
    setAuthState({
      user: response.user,
      token: response.token,
      isAuthenticated: true,
      isLoading: false,
    });
    pushNotificationsService.syncToken().catch(() => undefined);
  };

  const register = async (data: RegisterData): Promise<void> => {
    await authService.register(data);
  };

  const logout = async (): Promise<void> => {
    await pushNotificationsService.unregisterToken().catch(() => undefined);
    await authService.logout();
    setAuthState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
  };

  const updateUser = async (updatedFields: Partial<AuthState['user']>): Promise<void> => {
    if (!authState.user) return;
    const updatedUser = { ...authState.user, ...updatedFields };
    setAuthState((prev) => ({ ...prev, user: updatedUser }));
    await authService.getToken(); // ensure token still valid
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    await AsyncStorage.setItem('@auth_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ ...authState, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

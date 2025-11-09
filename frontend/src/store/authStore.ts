import React from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: number;
  username: string;
  email: string;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  checkAuth: () => Promise<void>;
}

const API_BASE_URL = 'http://localhost:8000/api';

export const useAuthStore = create<AuthState>()(persist(
  (set, get) => ({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,

    login: async (username: string, password: string) => {
      set({ isLoading: true, error: null });
      
      try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username,
            password,
          }),
        });

        if (!response.ok) {
          let errorMessage = 'Error al iniciar sesión';
          try {
            const errorData = await response.json();
            errorMessage = errorData.detail || errorData.message || errorMessage;
          } catch {
            // Si no se puede parsear el JSON, usar mensaje por defecto
          }
          throw new Error(errorMessage);
        }

        const data = await response.json();
        const token = data.access_token;
        
        // Obtener información del usuario
        const userResponse = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!userResponse.ok) {
          throw new Error('Error al obtener información del usuario');
        }

        const userData = await userResponse.json();
        
        set({
          user: userData,
          token,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 
          (typeof error === 'string' ? error : 'Error desconocido');
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: errorMessage,
        });
        throw error;
      }
    },

    register: async (username: string, email: string, password: string) => {
      set({ isLoading: true, error: null });
      
      try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username,
            email,
            password,
          }),
        });

        if (!response.ok) {
          let errorMessage = 'Error al registrar usuario';
          try {
            const errorData = await response.json();
            errorMessage = errorData.detail || errorData.message || errorMessage;
          } catch {
            // Si no se puede parsear el JSON, usar mensaje por defecto
          }
          throw new Error(errorMessage);
        }

        const userData = await response.json();
        
        // Después del registro exitoso, hacer login automáticamente
        try {
          await get().login(username, password);
        } catch (loginError) {
          // Si el login falla después del registro exitoso, mostrar un mensaje específico
          const errorMessage = loginError instanceof Error ? loginError.message : 
            (typeof loginError === 'string' ? loginError : 'Error al iniciar sesión después del registro');
          throw new Error(errorMessage);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 
          (typeof error === 'string' ? error : 'Error desconocido');
        set({
          isLoading: false,
          error: errorMessage,
        });
        throw error;
      }
    },

    logout: () => {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        error: null,
      });
    },

    clearError: () => {
      set({ error: null });
    },

    setUser: (user: User) => {
      set({ user, isAuthenticated: true });
    },

    setToken: (token: string) => {
      set({ token });
    },

    checkAuth: async () => {
      const { token } = get();
      
      if (!token) {
        set({ isAuthenticated: false, user: null });
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Token inválido');
        }

        const userData = await response.json();
        set({
          user: userData,
          isAuthenticated: true,
          error: null,
        });
      } catch (error) {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null,
        });
      }
    },
  }),
  {
    name: 'auth-store',
    partialize: (state) => ({
      user: state.user,
      token: state.token,
      isAuthenticated: state.isAuthenticated,
    }),
  }
));

// Hook para inicializar la autenticación al cargar la app
export const useInitializeAuth = () => {
  const checkAuth = useAuthStore((state) => state.checkAuth);
  
  React.useEffect(() => {
    checkAuth();
  }, [checkAuth]);
};

// Función helper para obtener headers con autorización
export const getAuthHeaders = () => {
  const token = useAuthStore.getState().token;
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
};
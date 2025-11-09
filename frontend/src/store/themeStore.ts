import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark' | 'system';

export interface ThemeState {
  theme: Theme;
  isDarkMode: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

// Función para detectar preferencia del sistema
const getSystemTheme = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

// Función para aplicar el tema al DOM
const applyTheme = (isDark: boolean) => {
  if (typeof document === 'undefined') return;
  
  const root = document.documentElement;
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

// Función para determinar si debe usar tema oscuro
const shouldUseDarkMode = (theme: Theme): boolean => {
  switch (theme) {
    case 'dark':
      return true;
    case 'light':
      return false;
    case 'system':
      return getSystemTheme();
    default:
      return false;
  }
};

export const useThemeStore = create<ThemeState>()(persist(
  (set, get) => {
    // Escuchar cambios en la preferencia del sistema
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      
      const handleSystemThemeChange = () => {
        const { theme } = get();
        if (theme === 'system') {
          const isDark = getSystemTheme();
          set({ isDarkMode: isDark });
          applyTheme(isDark);
        }
      };
      
      mediaQuery.addEventListener('change', handleSystemThemeChange);
    }
    
    return {
      theme: 'system',
      isDarkMode: getSystemTheme(),
      
      setTheme: (theme: Theme) => {
        const isDark = shouldUseDarkMode(theme);
        set({ theme, isDarkMode: isDark });
        applyTheme(isDark);
      },
      
      toggleTheme: () => {
        const { theme } = get();
        let newTheme: Theme;
        
        switch (theme) {
          case 'light':
            newTheme = 'dark';
            break;
          case 'dark':
            newTheme = 'system';
            break;
          case 'system':
            newTheme = 'light';
            break;
          default:
            newTheme = 'system';
        }
        
        const isDark = shouldUseDarkMode(newTheme);
        set({ theme: newTheme, isDarkMode: isDark });
        applyTheme(isDark);
      },
    };
  },
  {
    name: 'theme-store',
    onRehydrateStorage: () => (state) => {
      if (state) {
        // Aplicar tema al cargar desde localStorage
        applyTheme(state.isDarkMode);
      }
    },
  }
));

// Hook para inicializar el tema al cargar la aplicación
export const useInitializeTheme = () => {
  const { theme, setTheme } = useThemeStore();
  
  React.useEffect(() => {
    // Aplicar tema inicial
    const isDark = shouldUseDarkMode(theme);
    applyTheme(isDark);
  }, [theme]);
};

// Exportar React para el hook
import React from 'react';
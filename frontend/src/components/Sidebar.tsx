import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Home,
  Search,
  Library,
  Heart,
  ListMusic,
  Plus,
  Music,
  Moon,
  Sun,
  Monitor,
  User,
  LogIn,
  LogOut,
} from 'lucide-react';
import { useThemeStore } from '../store/themeStore';
import { useAuthStore } from '../store/authStore';
import AuthModal from './AuthModal';

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { theme, toggleTheme, isDarkMode } = useThemeStore();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const navigationItems = [
    { path: '/', icon: Home, label: 'Inicio' },
    { path: '/search', icon: Search, label: 'Buscar' },
    { path: '/library', icon: Library, label: 'Tu biblioteca' },
  ];

  const libraryItems = [
    { path: '/favorites', icon: Heart, label: 'Canciones que te gustan' },
    { path: '/playlists', icon: ListMusic, label: 'Playlists' },
  ];

  const getThemeIcon = () => {
    switch (theme) {
      case 'light':
        return Sun;
      case 'dark':
        return Moon;
      case 'system':
        return Monitor;
      default:
        return Monitor;
    }
  };

  const ThemeIcon = getThemeIcon();

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <motion.aside
      initial={{ x: -300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="w-72 bg-gradient-to-b from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 border-r border-gray-200/50 dark:border-gray-700/50 flex flex-col h-full shadow-xl backdrop-blur-sm"
    >
      {/* Logo */}
      <div className="p-8 border-b border-gray-200/30 dark:border-gray-700/30">
        <Link to="/" className="flex items-center space-x-4 group">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl blur-sm opacity-75 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative p-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl group-hover:scale-105 transition-transform duration-300">
              <Music className="w-7 h-7 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Music Track
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">
              Tu música favorita
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-6 py-8 space-y-3">
        {/* Main Navigation */}
        <div className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <motion.div
                key={item.path}
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.2 }}
              >
                <Link
                  to={item.path}
                  className={`
                    group flex items-center space-x-4 px-4 py-3.5 rounded-xl transition-all duration-300 relative overflow-hidden
                    ${
                      active
                        ? 'bg-gradient-to-r from-purple-500/10 to-pink-500/10 text-purple-600 dark:text-purple-400 font-semibold shadow-lg border border-purple-200/50 dark:border-purple-700/50'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-gray-100 hover:to-gray-50 dark:hover:from-gray-800 dark:hover:to-gray-700 hover:text-gray-900 dark:hover:text-white hover:shadow-md'
                    }
                  `}
                >
                {active && (
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-pink-500/5 rounded-xl"></div>
                )}
                <Icon className={`w-6 h-6 relative z-10 transition-transform duration-300 group-hover:scale-110 ${
                  active ? 'text-purple-600 dark:text-purple-400' : 'group-hover:text-purple-500'
                }`} />
                <span className="text-sm font-medium relative z-10">{item.label}</span>
                {active && (
                  <div className="absolute right-2 w-2 h-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></div>
                )}
                </Link>
              </motion.div>
            );
          })}
        </div>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gradient-to-r from-transparent via-gray-300 dark:via-gray-600 to-transparent"></div>
          </div>
        </div>

        {/* Library Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-4 py-3">
            <h3 className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
              Tu biblioteca
            </h3>
            <motion.button 
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 rounded-xl hover:bg-gradient-to-r hover:from-purple-100 hover:to-pink-100 dark:hover:from-purple-900/30 dark:hover:to-pink-900/30 transition-all duration-300 group"
            >
              <Plus className="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors" />
            </motion.button>
          </div>

          {libraryItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <motion.div
                key={item.path}
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.2 }}
              >
                <Link
                  to={item.path}
                  className={`
                    group flex items-center space-x-4 px-4 py-3.5 rounded-xl transition-all duration-300 relative overflow-hidden
                    ${
                      active
                        ? 'bg-gradient-to-r from-purple-500/10 to-pink-500/10 text-purple-600 dark:text-purple-400 font-semibold shadow-lg border border-purple-200/50 dark:border-purple-700/50'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-gray-100 hover:to-gray-50 dark:hover:from-gray-800 dark:hover:to-gray-700 hover:text-gray-900 dark:hover:text-white hover:shadow-md'
                    }
                  `}
                >
                {active && (
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-pink-500/5 rounded-xl"></div>
                )}
                <Icon className={`w-6 h-6 relative z-10 transition-transform duration-300 group-hover:scale-110 ${
                  active ? 'text-purple-600 dark:text-purple-400' : 'group-hover:text-purple-500'
                }`} />
                <span className="text-sm font-medium relative z-10">{item.label}</span>
                {active && (
                  <div className="absolute right-2 w-2 h-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></div>
                )}
                </Link>
              </motion.div>
            );
          })}
        </div>

        {/* Recent Playlists */}
        <div className="space-y-2 mt-6">
          <h3 className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider px-4 py-2">
            Creadas recientemente
          </h3>
          
          {/* Placeholder for recent playlists */}
          <div className="px-4 py-4 mx-2 rounded-xl bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 border border-gray-200/50 dark:border-gray-600/50">
            <div className="text-sm text-gray-600 dark:text-gray-300 text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center">
                <ListMusic className="w-6 h-6 text-purple-500" />
              </div>
              <p className="font-medium">No hay playlists recientes</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Crea tu primera playlist</p>
            </div>
          </div>
        </div>
      </nav>

      {/* User Section */}
      <div className="p-6 border-t border-gray-200/30 dark:border-gray-700/30">
        {isAuthenticated && user ? (
          <div className="space-y-3">
            {/* User Info */}
            <div className="flex items-center space-x-3 p-3 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border border-purple-200/50 dark:border-purple-700/50">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                  {user.username}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                  {user.email}
                </p>
              </div>
            </div>
            
            {/* Logout Button */}
            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={logout}
              className="w-full group flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-red-50 hover:to-pink-50 dark:hover:from-red-900/20 dark:hover:to-pink-900/20 hover:text-red-600 dark:hover:text-red-400 transition-all duration-300 border border-transparent hover:border-red-200/50 dark:hover:border-red-700/50 hover:shadow-lg"
            >
              <LogOut className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
              <span className="text-sm font-medium">Cerrar Sesión</span>
            </motion.button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Login Button */}
            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setAuthMode('login');
                setShowAuthModal(true);
              }}
              className="w-full group flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 dark:hover:from-purple-900/20 dark:hover:to-pink-900/20 hover:text-purple-600 dark:hover:text-purple-400 transition-all duration-300 border border-transparent hover:border-purple-200/50 dark:hover:border-purple-700/50 hover:shadow-lg"
            >
              <LogIn className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
              <span className="text-sm font-medium">Iniciar Sesión</span>
            </motion.button>
            
            {/* Register Button */}
            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setAuthMode('register');
                setShowAuthModal(true);
              }}
              className="w-full group flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-blue-900/20 dark:hover:to-purple-900/20 hover:text-blue-600 dark:hover:text-blue-400 transition-all duration-300 border border-transparent hover:border-blue-200/50 dark:hover:border-blue-700/50 hover:shadow-lg"
            >
              <User className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
              <span className="text-sm font-medium">Registrarse</span>
            </motion.button>
          </div>
        )}
      </div>

      {/* Theme Toggle */}
      <div className="p-6 border-t border-gray-200/30 dark:border-gray-700/30">
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={toggleTheme}
          className="w-full group flex items-center space-x-4 px-4 py-3.5 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 dark:hover:from-purple-900/20 dark:hover:to-pink-900/20 hover:text-purple-600 dark:hover:text-purple-400 transition-all duration-300 border border-transparent hover:border-purple-200/50 dark:hover:border-purple-700/50 hover:shadow-lg"
        >
          <ThemeIcon className="w-6 h-6 transition-transform duration-300 group-hover:scale-110 group-hover:text-purple-500" />
          <span className="text-sm font-medium">
            Tema: {theme === 'system' ? 'Sistema' : theme === 'dark' ? 'Oscuro' : 'Claro'}
          </span>
        </motion.button>
      </div>

      {/* Footer */}
      <div className="p-6 border-t border-gray-200/30 dark:border-gray-700/30 bg-gradient-to-r from-gray-50/50 to-white dark:from-gray-800/50 dark:to-gray-900">
        <div className="text-center">
          <div className="inline-flex items-center space-x-2 px-3 py-2 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 border border-purple-200/50 dark:border-purple-700/50">
            <div className="w-2 h-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-pulse"></div>
            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">Music Track v1.0.0</span>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-3 font-medium">
            Hecho con <span className="text-red-500 animate-pulse">❤️</span> para la música
          </p>
        </div>
      </div>
      
      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialMode={authMode}
      />
    </motion.aside>
  );
};

export default Sidebar;
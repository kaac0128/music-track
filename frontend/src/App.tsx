import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Player from './components/Player';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Search from './pages/Search';
import Library from './pages/Library';
import PlaylistDetail from './pages/PlaylistDetail';
import Favorites from './pages/Favorites';
import { useThemeStore } from './store/themeStore';
import { usePlayerStore } from './store/playerStore';
import { useInitializeAuth } from './store/authStore';
import './index.css';

function App() {
  const { isDarkMode } = useThemeStore();
  const { currentSong } = usePlayerStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Initialize authentication on app start
  useInitializeAuth();

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <div className={`${isDarkMode ? 'dark' : ''} h-screen overflow-hidden`}>
      <div className="flex h-full bg-gray-50 dark:bg-dark-900 text-gray-900 dark:text-gray-100">
        <Router>
          {/* Mobile Menu Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleMobileMenu}
            className="lg:hidden fixed top-4 left-4 z-50 p-3 bg-white dark:bg-dark-800 rounded-xl shadow-lg border border-gray-200 dark:border-dark-600 text-gray-700 dark:text-gray-300"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </motion.button>

          {/* Mobile Overlay */}
          <AnimatePresence>
            {isMobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
              />
            )}
          </AnimatePresence>

          {/* Sidebar */}
          <div className={`
            ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
            lg:translate-x-0 fixed lg:relative z-40 lg:z-auto
            transition-transform duration-300 ease-in-out lg:transition-none
            w-72 lg:w-72 h-full
          `}>
            <Sidebar />
          </div>
          
          {/* Main Content */}
          <main className="flex-1 flex flex-col overflow-hidden lg:ml-0">
            {/* Mobile Header Spacer */}
            <div className="lg:hidden h-16"></div>
            
            <div className="flex-1 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: currentSong ? 0.2 : 0.5 }}
                className="min-h-full p-4 lg:p-6"
              >
                <Routes>
                  <Route path="/" element={<ProtectedRoute requireAuth={false}><Home /></ProtectedRoute>} />
                  <Route path="/search" element={<ProtectedRoute requireAuth={false}><Search /></ProtectedRoute>} />
                  <Route path="/library" element={<ProtectedRoute><Library /></ProtectedRoute>} />
                  <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
                  <Route path="/playlist/:id" element={<ProtectedRoute><PlaylistDetail /></ProtectedRoute>} />
                </Routes>
              </motion.div>
            </div>
            
            {/* Player - Solo mostrar si hay una canción seleccionada */}
            <AnimatePresence>
              {currentSong && (
                <motion.div
                  initial={{ y: 100, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 100, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="relative z-30"
                >
                  <Player />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </Router>
      </div>
    </div>
  );
}

export default App;
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion } from 'framer-motion';
import { Music, LogIn } from 'lucide-react';
import AuthModal from './AuthModal';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requireAuth = true 
}) => {
  const { isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();
  const [showAuthModal, setShowAuthModal] = React.useState(false);

  // Mostrar loading mientras se verifica la autenticación
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="rounded-full h-8 w-8 border-b-2 border-primary-500 animate-spin"></div>
      </div>
    );
  }

  // Si no requiere autenticación, mostrar el contenido
  if (!requireAuth) {
    return <>{children}</>;
  }

  // Si requiere autenticación pero el usuario no está autenticado
  if (requireAuth && !isAuthenticated) {
    return (
      <>
        <div className="p-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <Music className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
            <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
              Inicia sesión para acceder
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              Necesitas iniciar sesión para acceder a esta sección
            </p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="inline-flex items-center px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Iniciar Sesión
            </button>
          </motion.div>
        </div>
        
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          initialMode="login"
        />
      </>
    );
  }

  // Usuario autenticado, mostrar el contenido
  return <>{children}</>;
};

export default ProtectedRoute;
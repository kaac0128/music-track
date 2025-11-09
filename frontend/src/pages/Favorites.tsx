import React, { useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Heart, Play, Pause, Clock, Trash2, Music } from 'lucide-react';
import { usePlayerStore, useIsCurrentSong, useIsPlaying, Song } from '../store/playerStore';
import { useFavoritesStore } from '../store/favoritesStore';
import { useAuthStore } from '../store/authStore';

const Favorites: React.FC = () => {
  const { currentSong, playSong, togglePlayPause } = usePlayerStore();
  const { favorites, loading, error, loadFavorites, removeFavorite, clearError } = useFavoritesStore();
  const { isAuthenticated } = useAuthStore();

  // Cargar favoritos al montar el componente solo si está autenticado
  useEffect(() => {
    if (isAuthenticated) {
      loadFavorites();
    }
  }, [loadFavorites, isAuthenticated]);

  // Manejar reproducción de canción
  const handlePlaySong = useCallback((favorite: any) => {
    const song: Song = {
      youtube_id: favorite.youtube_id,
      title: favorite.title,
      channel: favorite.channel,
      duration: favorite.duration || 0,
      thumbnail_url: favorite.thumbnail_url || ''
    };

    if (currentSong?.youtube_id === song.youtube_id) {
      togglePlayPause();
    } else {
      playSong(song);
    }
  }, [currentSong?.youtube_id, togglePlayPause, playSong]);

  // Manejar eliminación de favorito
  const handleRemoveFavorite = useCallback(async (youtubeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await removeFavorite(youtubeId);
    } catch (error) {
      console.error('Error removing favorite:', error);
    }
  }, [removeFavorite]);

  // Formatear duración
  const formatDuration = (duration: number | undefined): string => {
    if (!duration) return '0:00';
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Formatear fecha
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Componente de elemento favorito
  const FavoriteItem: React.FC<{ favorite: any; index: number }> = React.memo(({ favorite, index }) => {
    const isCurrentSong = useIsCurrentSong(favorite.youtube_id);
    const isPlaying = useIsPlaying();
    const { isLoading } = usePlayerStore();
    const isCurrentlyPlaying = isCurrentSong && isPlaying;
    const isCurrentlyLoading = isCurrentSong && isLoading;
    const hasActivePlayback = currentSong && isPlaying;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        whileHover={hasActivePlayback ? {} : { scale: 1.02, y: -2 }}
        className={`group flex items-center space-x-3 md:space-x-4 p-3 md:p-4 rounded-xl cursor-pointer border border-transparent ${
          hasActivePlayback 
            ? 'hover:bg-gray-50 dark:hover:bg-dark-700 transition-colors duration-200 hover:shadow-md' 
            : 'hover:bg-gradient-to-r hover:from-gray-50 hover:to-white dark:hover:from-dark-700 dark:hover:to-dark-600 transition-all duration-300 hover:shadow-lg hover:border-gray-200 dark:hover:border-dark-500'
        }`}
        onClick={() => !isCurrentlyLoading && handlePlaySong(favorite)}
      >
        <div className="relative group/image flex-shrink-0">
          <img
            src={favorite.thumbnail_url || '/placeholder-music.jpg'}
            alt={favorite.title}
            className={`w-12 h-12 md:w-16 md:h-16 rounded-xl object-cover shadow-md ${
              hasActivePlayback 
                ? 'transition-shadow duration-200' 
                : 'group-hover:shadow-xl transition-all duration-300 group-hover:scale-105'
            }`}
          />
          <div className={`absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded-xl flex items-center justify-center backdrop-blur-sm ${
            hasActivePlayback ? 'transition-all duration-200' : 'transition-all duration-300'
          }`}>
            <motion.button 
              whileHover={hasActivePlayback ? {} : { scale: 1.1 }}
              whileTap={hasActivePlayback ? {} : { scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation();
                if (!isCurrentlyLoading) handlePlaySong(favorite);
              }}
              disabled={isCurrentlyLoading}
              className={`opacity-0 group-hover:opacity-100 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white rounded-full p-2.5 shadow-lg ${
                hasActivePlayback ? 'transition-all duration-200' : 'transition-all duration-300'
              } ${
                isCurrentlyLoading ? 'cursor-not-allowed opacity-50' : ''
              }`}
            >
              {isCurrentlyLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isCurrentlyPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" />
              )}
            </motion.button>
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 dark:text-white text-xs md:text-sm line-clamp-2 group-hover:text-primary-500 transition-all duration-300">
            {favorite.title}
          </h3>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 truncate mt-1 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors duration-300">
            {favorite.channel}
          </p>
          <div className="flex items-center space-x-2 md:space-x-4 mt-1 md:mt-2 text-xs text-gray-400 dark:text-gray-500">
            <span className="flex items-center space-x-1">
              <Clock className="w-3 h-3" />
              <span>{formatDuration(favorite.duration)}</span>
            </span>
            <span className="hidden sm:inline">
              Agregado el {formatDate(favorite.added_at)}
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-1 md:space-x-2 flex-shrink-0">
          <motion.button 
            whileHover={hasActivePlayback ? {} : { scale: 1.1 }}
            whileTap={hasActivePlayback ? {} : { scale: 0.95 }}
            onClick={(e) => handleRemoveFavorite(favorite.youtube_id, e)}
            className={`opacity-0 group-hover:opacity-100 p-1.5 md:p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full hover:text-red-500 group/trash ${
              hasActivePlayback ? 'transition-all duration-200' : 'transition-all duration-300'
            }`}
            title="Quitar de favoritos"
          >
            <Trash2 className="w-3.5 h-3.5 md:w-4 md:h-4 text-gray-400 group-hover/trash:text-red-500 transition-colors" />
          </motion.button>
        </div>
      </motion.div>
    );
  });

  // Limpiar error al desmontar
  useEffect(() => {
    return () => {
      if (error) clearError();
    };
  }, [error, clearError]);

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 md:mb-8"
      >
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-2 bg-gradient-to-r from-red-500 to-pink-500 rounded-xl">
            <Heart className="w-6 h-6 text-white fill-white" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
            Mis Favoritos
          </h1>
        </div>
        <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">
          {favorites.length > 0 
            ? `${favorites.length} canción${favorites.length !== 1 ? 'es' : ''} guardada${favorites.length !== 1 ? 's' : ''}`
            : 'No tienes canciones favoritas aún'
          }
        </p>
      </motion.div>

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl"
        >
          <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
          <button
            onClick={clearError}
            className="mt-2 text-xs text-red-500 hover:text-red-700 underline"
          >
            Cerrar
          </button>
        </motion.div>
      )}

      {/* Loading State */}
      {loading && favorites.length === 0 && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
          <span className="ml-3 text-gray-600 dark:text-gray-400">Cargando favoritos...</span>
        </div>
      )}

      {/* Favorites List */}
      {!loading && favorites.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-dark-800 rounded-xl border border-gray-100 dark:border-dark-600 divide-y divide-gray-100 dark:divide-dark-700"
        >
          {favorites.map((favorite, index) => (
            <FavoriteItem key={favorite.id} favorite={favorite} index={index} />
          ))}
        </motion.div>
      )}

      {/* Empty State */}
      {!loading && favorites.length === 0 && !error && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-center py-12"
        >
          <div className="mb-6">
            <div className="mx-auto w-16 h-16 bg-gradient-to-r from-red-100 to-pink-100 dark:from-red-900/20 dark:to-pink-900/20 rounded-full flex items-center justify-center mb-4">
              <Heart className="w-8 h-8 text-red-400" />
            </div>
            <Music className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          </div>
          <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
            No tienes favoritos aún
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            Busca música y haz clic en el corazón para agregar canciones a tus favoritos
          </p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => window.location.href = '/search'}
            className="px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Buscar Música
          </motion.button>
        </motion.div>
      )}
    </div>
  );
};

export default Favorites;
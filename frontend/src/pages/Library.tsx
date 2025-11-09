import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Heart, Music, Plus, Play, Pause, MoreHorizontal, Trash2, LogIn } from 'lucide-react';
import { usePlayerStore, Song } from '../store/playerStore';
import { useFavoritesStore } from '../store/favoritesStore';
import { usePlaylistsStore } from '../store/playlistsStore';
import { useAuthStore } from '../store/authStore';
import { Link } from 'react-router-dom';

interface Playlist {
  id: number;
  name: string;
  description?: string;
  created_at: string;
  song_count: number;
}

const Library: React.FC = () => {
  const { currentSong, isPlaying, playSong, togglePlayPause } = usePlayerStore();
  const { isAuthenticated, user } = useAuthStore();
  const { 
    favorites, 
    loading: favoritesLoading, 
    error: favoritesError, 
    loadFavorites,
    removeFavorite 
  } = useFavoritesStore();
  const { 
    playlists, 
    loading: playlistsLoading, 
    error: playlistsError, 
    loadPlaylists, 
    createPlaylist,
    deletePlaylist 
  } = usePlaylistsStore();
  
  const [activeTab, setActiveTab] = useState<'favorites' | 'playlists'>('favorites');
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDescription, setNewPlaylistDescription] = useState('');
  
  const loading = activeTab === 'favorites' ? favoritesLoading : playlistsLoading;
  const error = activeTab === 'favorites' ? favoritesError : playlistsError;

  const formatDuration = (duration: number | undefined): string => {
    if (!duration) return '0:00';
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    
    if (activeTab === 'favorites') {
      loadFavorites();
    } else {
      loadPlaylists();
    }
  }, [activeTab, isAuthenticated, loadFavorites, loadPlaylists]);
  const handleCreatePlaylist = async () => {
    if (!newPlaylistName.trim()) return;

    try {
      await createPlaylist({
        name: newPlaylistName,
        description: newPlaylistDescription || undefined
      });
      
      setNewPlaylistName('');
      setNewPlaylistDescription('');
      setShowCreatePlaylist(false);
    } catch (error) {
      console.error('Error creating playlist:', error);
    }
  };

  const handlePlaySong = (song: Song) => {
    if (currentSong?.youtube_id === song.youtube_id) {
      togglePlayPause();
    } else {
      playSong(song);
    }
  };

  const FavoriteItem: React.FC<{ song: Song; index: number }> = ({ song, index }) => {
    const isCurrentSong = currentSong?.youtube_id === song.youtube_id;
    const isCurrentlyPlaying = isCurrentSong && isPlaying;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.02, y: -2 }}
        transition={{ delay: index * 0.05 }}
        className="group flex items-center space-x-4 p-4 rounded-xl hover:bg-gradient-to-r hover:from-gray-50 hover:to-white dark:hover:from-dark-700 dark:hover:to-dark-600 transition-all duration-300 hover:shadow-lg border border-transparent hover:border-gray-200 dark:hover:border-dark-500"
      >
        <div className="relative cursor-pointer group/image" onClick={() => handlePlaySong(song)}>
          <img
            src={song.thumbnail_url}
            alt={song.title}
            className="w-12 h-12 rounded-xl object-cover shadow-md group-hover:shadow-xl transition-all duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded-xl transition-all duration-300 flex items-center justify-center backdrop-blur-sm">
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="opacity-0 group-hover:opacity-100 transition-all duration-300 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white rounded-full p-1.5 shadow-lg"
            >
              {isCurrentlyPlaying ? (
                <Pause className="w-4 h-4 text-white" />
              ) : (
                <Play className="w-4 h-4 text-white ml-0.5" />
              )}
            </motion.button>
          </div>
        </div>
        
        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handlePlaySong(song)}>
          <h4 className="font-medium text-gray-900 dark:text-white text-sm truncate group-hover:text-primary-500 transition-all duration-300">
            {song.title}
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors duration-300">
            {song.channel}
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-xs text-gray-400 dark:text-gray-500">
            {formatDuration(song.duration)}
          </span>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => removeFavorite(song.youtube_id)}
            className="opacity-0 group-hover:opacity-100 transition-all duration-300 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full text-red-500 hover:shadow-md"
          >
            <Trash2 className="w-4 h-4" />
          </motion.button>
        </div>
      </motion.div>
    );
  };

  const PlaylistItem: React.FC<{ playlist: Playlist; index: number }> = ({ playlist, index }) => {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.03, y: -4 }}
        transition={{ delay: index * 0.05 }}
        className="group bg-white dark:bg-dark-800 rounded-xl p-4 hover:bg-gradient-to-br hover:from-white hover:to-gray-50 dark:hover:from-dark-700 dark:hover:to-dark-600 transition-all duration-300 cursor-pointer border border-gray-100 dark:border-dark-600 hover:border-primary-200 dark:hover:border-primary-700 hover:shadow-xl"
      >
        <Link to={`/playlist/${playlist.id}`} className="block">
          <div className="relative mb-4">
            <div className="w-full aspect-square bg-gradient-to-br from-primary-400 to-primary-600 rounded-lg flex items-center justify-center">
              <Music className="w-12 h-12 text-white" />
            </div>
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 rounded-lg transition-all duration-300 flex items-center justify-center backdrop-blur-sm">
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100 transition-all duration-300 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white rounded-full p-3 shadow-lg"
              >
                <Play className="w-6 h-6 ml-0.5" />
              </motion.button>
            </div>
          </div>
        </Link>
        
        <div className="space-y-2">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <Link to={`/playlist/${playlist.id}`}>
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm line-clamp-2 group-hover:text-primary-500 transition-all duration-300">
                  {playlist.name}
                </h3>
              </Link>
              {playlist.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mt-1">
                  {playlist.description}
                </p>
              )}
            </div>
            <button
              onClick={(e) => {
                e.preventDefault();
                deletePlaylist(playlist.id);
              }}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 dark:hover:bg-red-900/20 rounded text-red-500"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {playlist.song_count} canciones
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {new Date(playlist.created_at).toLocaleDateString()}
            </span>
          </div>
        </div>
      </motion.div>
    );
  };

  // Verificar autenticación
  if (!isAuthenticated) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <Music className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
          <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
            Inicia sesión para ver tu biblioteca
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            Necesitas iniciar sesión para acceder a tus favoritos y playlists
          </p>
          <Link
            to="/login"
            className="inline-flex items-center px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
          >
            Iniciar Sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Tu Biblioteca
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Administra tu música favorita y playlists personalizadas
        </p>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex space-x-1 mb-8 bg-gray-100 dark:bg-dark-700 rounded-lg p-1"
      >
        <button
          onClick={() => setActiveTab('favorites')}
          className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-md transition-all ${
            activeTab === 'favorites'
              ? 'bg-white dark:bg-dark-800 text-primary-600 dark:text-primary-400 shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span className="font-medium">Favoritos</span>
        </button>
        
        <button
          onClick={() => setActiveTab('playlists')}
          className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-md transition-all ${
            activeTab === 'playlists'
              ? 'bg-white dark:bg-dark-800 text-primary-600 dark:text-primary-400 shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Music className="w-4 h-4" />
          <span className="font-medium">Playlists</span>
        </button>
      </motion.div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className={`rounded-full h-8 w-8 border-b-2 border-primary-500 ${
            currentSong && isPlaying ? 'animate-pulse' : 'animate-spin'
          }`}></div>
        </div>
      ) : (
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'favorites' ? (
            <div>
              {favorites.length > 0 ? (
                <div className="bg-white dark:bg-dark-800 rounded-xl border border-gray-100 dark:border-dark-600 divide-y divide-gray-100 dark:divide-dark-700">
                  {favorites.map((song, index) => (
                    <FavoriteItem key={song.youtube_id} song={song} index={index} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Heart className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
                  <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
                    No tienes favoritos aún
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-6">
                    Agrega canciones a tus favoritos para verlas aquí
                  </p>
                  <Link
                    to="/search"
                    className="inline-flex items-center px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                  >
                    Buscar música
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div>
              {/* Create Playlist Button */}
              <div className="mb-6">
                <button
                  onClick={() => setShowCreatePlaylist(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Crear Playlist</span>
                </button>
              </div>

              {/* Create Playlist Modal */}
              {showCreatePlaylist && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white dark:bg-dark-800 rounded-xl p-6 w-full max-w-md mx-4"
                  >
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                      Crear Nueva Playlist
                    </h3>
                    
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Nombre
                        </label>
                        <input
                          type="text"
                          value={newPlaylistName}
                          onChange={(e) => setNewPlaylistName(e.target.value)}
                          placeholder="Mi playlist"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-dark-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-dark-700 text-gray-900 dark:text-white"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Descripción (opcional)
                        </label>
                        <textarea
                          value={newPlaylistDescription}
                          onChange={(e) => setNewPlaylistDescription(e.target.value)}
                          placeholder="Describe tu playlist..."
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-dark-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-dark-700 text-gray-900 dark:text-white resize-none"
                        />
                      </div>
                    </div>
                    
                    <div className="flex space-x-3 mt-6">
                      <button
                        onClick={() => {
                          setShowCreatePlaylist(false);
                          setNewPlaylistName('');
                          setNewPlaylistDescription('');
                        }}
                        className="flex-1 px-4 py-2 border border-gray-300 dark:border-dark-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-700 transition-colors"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={handleCreatePlaylist}
                        disabled={!newPlaylistName.trim()}
                        className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                      >
                        Crear
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}

              {/* Playlists Grid */}
              {playlists.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {playlists.map((playlist, index) => (
                    <PlaylistItem key={playlist.id} playlist={playlist} index={index} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Music className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
                  <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
                    No tienes playlists aún
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-6">
                    Crea tu primera playlist para organizar tu música
                  </p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default Library;
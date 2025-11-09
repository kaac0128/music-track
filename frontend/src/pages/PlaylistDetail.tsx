import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Pause, Heart, MoreHorizontal, ArrowLeft, Trash2, Plus, Music, Clock } from 'lucide-react';
import { usePlayerSongState, usePlayerStore, Song } from '../store/playerStore';
import { usePlaylistsStore } from '../store/playlistsStore';
import { useAuthStore } from '../store/authStore';
import { PlaylistsService, PlaylistSongResponse } from '../services/playlistsService';

interface Playlist {
  id: number;
  name: string;
  description?: string;
  created_at: string;
  song_count: number;
}

const PlaylistDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentSong, isPlaying, playSong, togglePlayPause } = usePlayerSongState();
  const { setQueue } = usePlayerStore();
  const { isAuthenticated } = useAuthStore();
  const { 
    currentPlaylist, 
    currentPlaylistSongs, 
    loading, 
    loadPlaylist, 
    loadPlaylistSongs, 
    removeSongFromPlaylist: removeFromPlaylist,
    updatePlaylist: updatePlaylistInStore 
  } = usePlaylistsStore();
  
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  useEffect(() => {
    if (id && isAuthenticated) {
      loadPlaylist(parseInt(id));
      loadPlaylistSongs(parseInt(id));
    }
  }, [id, isAuthenticated, loadPlaylist, loadPlaylistSongs]);

  useEffect(() => {
    if (currentPlaylist) {
      setEditName(currentPlaylist.name);
      setEditDescription(currentPlaylist.description || '');
    }
  }, [currentPlaylist]);



  const handleRemoveSong = async (songId: number) => {
    if (id) {
      await removeFromPlaylist(parseInt(id), songId);
    }
  };

  const handleUpdatePlaylist = async () => {
    if (id) {
      await updatePlaylistInStore(parseInt(id), {
        name: editName,
        description: editDescription
      });
      setIsEditing(false);
    }
  };

  const handlePlaySong = (song: PlaylistSongResponse, index: number) => {
    if (currentSong?.youtube_id === song.youtube_id) {
      togglePlayPause();
    } else {
      // Establecer la cola de reproducción con todas las canciones de la playlist
      const queueSongs = currentPlaylistSongs.map(s => ({ 
        ...s, 
        duration: s.duration || 0 
      }));
      setQueue(queueSongs, index);
      playSong({ ...song, duration: song.duration || 0 });
    }
  };

  const playAllSongs = () => {
    if (currentPlaylistSongs.length > 0) {
      const queueSongs = currentPlaylistSongs.map(s => ({ 
        ...s, 
        duration: s.duration || 0 
      }));
      setQueue(queueSongs, 0);
      const firstSong = currentPlaylistSongs[0];
      playSong({ ...firstSong, duration: firstSong.duration || 0 });
    }
  };

  const formatDuration = (duration: number | undefined): string => {
    if (!duration) return '0:00';
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getTotalDuration = () => {
    const totalSeconds = currentPlaylistSongs.reduce((total, song) => {
      return total + (song.duration || 0);
    }, 0);
    
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  // Verificar autenticación
  if (!isAuthenticated) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <Music className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
          <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
            Inicia sesión para ver esta playlist
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            Necesitas iniciar sesión para acceder a tus playlists
          </p>
        </div>
      </div>
    );
  }

  const SongItem: React.FC<{ song: PlaylistSongResponse; index: number }> = ({ song, index }) => {
    const isCurrentSong = currentSong?.youtube_id === song.youtube_id;
    const isCurrentlyPlaying = isCurrentSong && isPlaying;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className="group flex items-center space-x-4 p-4 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-700 transition-colors"
      >
        <div className="w-8 text-center">
          <span className="text-sm text-gray-500 dark:text-gray-400 group-hover:hidden">
            {index + 1}
          </span>
          <button
            onClick={() => handlePlaySong(song, index)}
            className="hidden group-hover:block text-gray-700 dark:text-gray-300 hover:text-primary-500"
          >
            {isCurrentlyPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>
        </div>
        
        <div className="relative cursor-pointer" onClick={() => handlePlaySong(song, index)}>
          <img
            src={song.thumbnail_url}
            alt={song.title}
            className="w-12 h-12 rounded-lg object-cover"
          />
          {isCurrentSong && (
            <div className="absolute inset-0 bg-primary-500 bg-opacity-20 rounded-lg flex items-center justify-center">
              <div className="w-2 h-2 bg-primary-500 rounded-full animate-pulse"></div>
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handlePlaySong(song, index)}>
          <h4 className={`font-medium text-sm truncate transition-colors ${
            isCurrentSong 
              ? 'text-primary-500' 
              : 'text-gray-900 dark:text-white group-hover:text-primary-500'
          }`}>
            {song.title}
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {song.channel}
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 dark:hover:bg-dark-600 rounded">
            <Heart className="w-4 h-4 text-gray-400" />
          </button>
          
          <span className="text-xs text-gray-400 dark:text-gray-500 min-w-[35px] text-right">
            {formatDuration(song.duration)}
          </span>
          
          <button
            onClick={() => song.id && handleRemoveSong(song.id)}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 dark:hover:bg-red-900/20 rounded text-red-500"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          
          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 dark:hover:bg-dark-600 rounded">
            <MoreHorizontal className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </motion.div>
    );
  };

  if (!currentPlaylist) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className={`rounded-full h-8 w-8 border-b-2 border-primary-500 ${
          currentSong && isPlaying ? 'animate-pulse' : 'animate-spin'
        }`}></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center space-x-4 mb-8"
      >
        <button
          onClick={() => navigate('/library')}
          className="p-2 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-full transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Playlist
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Volver a la biblioteca
          </p>
        </div>
      </motion.div>

      {/* Playlist Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col md:flex-row space-y-6 md:space-y-0 md:space-x-8 mb-8"
      >
        {/* Playlist Cover */}
        <div className="flex-shrink-0">
          <div className="w-64 h-64 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center shadow-lg">
            <Music className="w-24 h-24 text-white" />
          </div>
        </div>
        
        {/* Playlist Details */}
        <div className="flex-1 flex flex-col justify-end space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">
              Playlist
            </p>
            
            {isEditing ? (
              <div className="space-y-3 mt-2">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="text-4xl font-bold bg-transparent border-b-2 border-primary-500 focus:outline-none text-gray-900 dark:text-white w-full"
                />
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Descripción de la playlist..."
                  className="text-gray-600 dark:text-gray-400 bg-transparent border border-gray-300 dark:border-dark-600 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-primary-500 w-full resize-none"
                  rows={2}
                />
                <div className="flex space-x-2">
                  <button
                    onClick={handleUpdatePlaylist}
                    className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors text-sm"
                  >
                    Guardar
                  </button>
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setEditName(currentPlaylist.name);
                      setEditDescription(currentPlaylist.description || '');
                    }}
                    className="px-4 py-2 border border-gray-300 dark:border-dark-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-700 transition-colors text-sm"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white">
                    {currentPlaylist.name}
                  </h1>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-full transition-colors"
                  >
                    <MoreHorizontal className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                  </button>
                </div>
                
                {currentPlaylist.description && (
                  <p className="text-gray-600 dark:text-gray-400 text-lg">
                    {currentPlaylist.description}
                  </p>
                )}
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
            <span>{currentPlaylistSongs.length} canciones</span>
            {currentPlaylistSongs.length > 0 && (
              <>
                <span>•</span>
                <span>{getTotalDuration()}</span>
              </>
            )}
            <span>•</span>
            <span>Creada el {new Date(currentPlaylist.created_at).toLocaleDateString()}</span>
          </div>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex items-center space-x-4 mb-8"
      >
        <button
          onClick={playAllSongs}
          disabled={currentPlaylistSongs.length === 0}
          className="flex items-center space-x-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-full transition-colors font-medium"
        >
          <Play className="w-5 h-5 ml-0.5" />
          <span>Reproducir todo</span>
        </button>
        
        <button className="p-3 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-full transition-colors">
          <Heart className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        
        <button className="p-3 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-full transition-colors">
          <Plus className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
      </motion.div>

      {/* Songs List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className={`rounded-full h-8 w-8 border-b-2 border-primary-500 ${
            currentSong && isPlaying ? 'animate-pulse' : 'animate-spin'
          }`}></div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {currentPlaylistSongs.length > 0 ? (
            <div className="bg-white dark:bg-dark-800 rounded-xl border border-gray-100 dark:border-dark-600">
              {/* Table Header */}
              <div className="flex items-center space-x-4 p-4 border-b border-gray-100 dark:border-dark-700 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                <div className="w-8 text-center">#</div>
                <div className="w-12"></div>
                <div className="flex-1">Título</div>
                <div className="w-12"></div>
                <div className="w-12 text-center">
                  <Clock className="w-4 h-4 mx-auto" />
                </div>
                <div className="w-12"></div>
                <div className="w-12"></div>
              </div>
              
              {/* Songs */}
              <div className="divide-y divide-gray-100 dark:divide-dark-700">
                {currentPlaylistSongs.map((song, index) => (
                  <SongItem key={song.youtube_id} song={song} index={index} />
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Music className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
              <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
                Esta playlist está vacía
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Busca música y agrégala a esta playlist
              </p>
              <button
                onClick={() => navigate('/search')}
                className="inline-flex items-center px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4 mr-2" />
                Agregar canciones
              </button>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default PlaylistDetail;
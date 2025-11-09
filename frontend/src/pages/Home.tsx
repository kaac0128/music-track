import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Heart, Plus, Clock, TrendingUp } from 'lucide-react';
import { usePlayerSongState, useIsCurrentSong, useIsPlaying, Song } from '../store/playerStore';
import axios from 'axios';

interface ExtendedSong extends Omit<Song, 'duration'> {
  view_count?: string;
  duration: string;
}

const Home: React.FC = () => {
  const { currentSong, isPlaying, playSong, togglePlayPause } = usePlayerSongState();
  const [trendingSongs, setTrendingSongs] = useState<ExtendedSong[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<ExtendedSong[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrendingSongs();
    // En una implementación real, aquí cargarías las canciones reproducidas recientemente
    setRecentlyPlayed([
      {
        youtube_id: 'dQw4w9WgXcQ',
        title: 'Never Gonna Give You Up',
        channel: 'Rick Astley',
        duration: '3:33',
        thumbnail_url: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg'
      }
    ]);
  }, []);

  const fetchTrendingSongs = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/trending');
      setTrendingSongs(response.data.results || []);
    } catch (error) {
      console.error('Error fetching trending songs:', error);
      // Datos de ejemplo en caso de error
      setTrendingSongs([
        {
          youtube_id: 'dQw4w9WgXcQ',
          title: 'Never Gonna Give You Up',
          channel: 'Rick Astley',
          duration: '3:33',
          thumbnail_url: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg'
        },
        {
          youtube_id: 'L_jWHffIx5E',
          title: 'Smells Like Teen Spirit',
          channel: 'Nirvana',
          duration: '5:01',
          thumbnail_url: 'https://img.youtube.com/vi/L_jWHffIx5E/mqdefault.jpg'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handlePlaySong = (song: ExtendedSong) => {
    if (currentSong?.youtube_id === song.youtube_id) {
      togglePlayPause();
    } else {
      playSong({ ...song, duration: parseFloat(song.duration) || 0 });
    }
  };

  const SongCard: React.FC<{ song: ExtendedSong; index: number }> = React.memo(({ song, index }) => {
    const isCurrentSong = useIsCurrentSong(song.youtube_id);
    const isPlaying = useIsPlaying();
    const isCurrentlyPlaying = isCurrentSong && isPlaying;
    const hasActivePlayback = currentSong && isPlaying;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 }}
        className={`group bg-gradient-to-br from-white to-gray-50 dark:from-dark-800 dark:to-dark-700 rounded-2xl p-5 cursor-pointer border border-gray-100 dark:border-dark-600 ${
          hasActivePlayback 
            ? 'hover:shadow-lg transition-shadow duration-200' 
            : 'hover:shadow-2xl hover:scale-105 transition-all duration-500 hover:border-primary-200 dark:hover:border-primary-700'
        } backdrop-blur-sm`}
        onClick={() => handlePlaySong(song)}
      >
        <div className="relative mb-4 overflow-hidden rounded-xl">
          <img
            src={song.thumbnail_url}
            alt={song.title}
            className={`w-full aspect-square object-cover ${
              hasActivePlayback 
                ? 'transition-none' 
                : 'transform group-hover:scale-110 transition-transform duration-500'
            }`}
          />
          <div className={`absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 flex items-center justify-center ${
            hasActivePlayback ? 'transition-opacity duration-200' : 'transition-all duration-300'
          }`}>
            <button className={`bg-white/20 backdrop-blur-md hover:bg-white/30 text-white rounded-full p-4 shadow-xl ${
              hasActivePlayback 
                ? 'transform scale-100 transition-colors duration-200' 
                : 'transform scale-75 group-hover:scale-100 transition-all duration-300'
            }`}>
              {isCurrentlyPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6 ml-0.5" />
              )}
            </button>
          </div>
          {isCurrentlyPlaying && (
            <div className="absolute top-3 right-3 bg-primary-500 text-white rounded-full p-1.5 shadow-lg">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            </div>
          )}
        </div>
        
        <div className="space-y-3">
          <h3 className="font-bold text-gray-900 dark:text-white text-sm line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors leading-tight">
            {song.title}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 font-medium">
            {song.channel}
          </p>
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-dark-600 px-2 py-1 rounded-full font-medium">
              {song.duration}
            </span>
            <div className="flex items-center space-x-1">
              <button className="opacity-0 group-hover:opacity-100 transition-all duration-300 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full hover:text-red-500 transform hover:scale-110">
                <Heart className="w-4 h-4 text-gray-400" />
              </button>
              <button className="opacity-0 group-hover:opacity-100 transition-all duration-300 p-2 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-full hover:text-primary-500 transform hover:scale-110">
                <Plus className="w-4 h-4 text-gray-400" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  });

  const SongRow: React.FC<{ song: ExtendedSong; index: number }> = React.memo(({ song, index }) => {
    const isCurrentSong = useIsCurrentSong(song.youtube_id);
    const isPlaying = useIsPlaying();
    const isCurrentlyPlaying = isCurrentSong && isPlaying;
    const hasActivePlayback = currentSong && isPlaying;

    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.05 }}
        className={`group flex items-center space-x-4 p-3 rounded-lg cursor-pointer ${
          hasActivePlayback 
            ? 'hover:bg-gray-50 dark:hover:bg-dark-700 transition-colors duration-150' 
            : 'hover:bg-gray-50 dark:hover:bg-dark-700 transition-colors'
        }`}
        onClick={() => handlePlaySong(song)}
      >
        <div className="relative">
          <img
            src={song.thumbnail_url}
            alt={song.title}
            className="w-12 h-12 rounded-lg object-cover"
          />
          <div className={`absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded-lg flex items-center justify-center ${
            hasActivePlayback ? 'transition-all duration-150' : 'transition-all duration-200'
          }`}>
            <button className={`opacity-0 group-hover:opacity-100 ${
              hasActivePlayback ? 'transition-opacity duration-150' : 'transition-opacity'
            }`}>
              {isCurrentlyPlaying ? (
                <Pause className="w-4 h-4 text-white" />
              ) : (
                <Play className="w-4 h-4 text-white ml-0.5" />
              )}
            </button>
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 dark:text-white text-sm truncate group-hover:text-primary-500 transition-colors">
            {song.title}
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {song.channel}
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className="text-xs text-gray-400 dark:text-gray-500">
            {song.duration}
          </span>
          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 dark:hover:bg-dark-600 rounded">
            <Heart className="w-4 h-4 text-gray-400" />
          </button>
          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 dark:hover:bg-dark-600 rounded">
            <Plus className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </motion.div>
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-dark-900 dark:via-dark-800 dark:to-dark-900">
      {/* Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-to-r from-primary-600 via-primary-500 to-purple-600 text-white"
      >
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-primary-600/90 to-purple-600/90"></div>
        
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-xl"></div>
          <div className="absolute top-20 -left-10 w-32 h-32 bg-purple-300/20 rounded-full blur-xl"></div>
          <div className="absolute bottom-10 right-20 w-24 h-24 bg-pink-300/20 rounded-full blur-xl"></div>
        </div>
        
        <div className="relative px-6 py-16 text-center space-y-6">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-4"
          >
            <TrendingUp className="w-10 h-10 text-white" />
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent px-4"
          >
            Bienvenido a MusicTrack
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-sm sm:text-base md:text-lg lg:text-xl text-white/90 max-w-2xl mx-auto leading-relaxed px-4"
          >
            Descubre, reproduce y disfruta de tu música favorita de YouTube con la mejor experiencia de streaming
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center pt-4 px-4"
          >
            <button className="w-full sm:w-auto bg-white text-primary-600 px-6 sm:px-8 py-3 rounded-full font-semibold hover:bg-gray-100 transform hover:scale-105 transition-all duration-300 shadow-lg text-sm sm:text-base">
              Explorar Música
            </button>
            <button className="w-full sm:w-auto border-2 border-white/30 text-white px-6 sm:px-8 py-3 rounded-full font-semibold hover:bg-white/10 backdrop-blur-sm transition-all duration-300 text-sm sm:text-base">
              Ver Tendencias
            </button>
          </motion.div>
        </div>
      </motion.div>
      
      <div className="px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-12">

        {/* Trending Section */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white dark:bg-dark-800 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 shadow-xl border border-gray-100 dark:border-dark-600"
        >
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-r from-primary-500 to-purple-500 rounded-xl">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                  Tendencias
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  Lo más popular ahora
                </p>
              </div>
            </div>
            <button className="text-primary-500 hover:text-primary-600 font-medium text-xs sm:text-sm hover:underline transition-colors">
              Ver todas
            </button>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
            {trendingSongs.slice(0, 10).map((song, index) => (
              <SongCard key={song.youtube_id} song={song} index={index} />
            ))}
          </div>
        </motion.section>

        {/* Recently Played Section */}
        {recentlyPlayed.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-white dark:bg-dark-800 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 shadow-xl border border-gray-100 dark:border-dark-600"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                    Reproducido recientemente
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                    Continúa donde lo dejaste
                  </p>
                </div>
              </div>
              <button className="text-green-500 hover:text-green-600 font-medium text-xs sm:text-sm hover:underline transition-colors">
                Ver historial
              </button>
            </div>
            
            <div className="bg-gradient-to-r from-gray-50 to-white dark:from-dark-700 dark:to-dark-600 rounded-xl border border-gray-100 dark:border-dark-500 overflow-hidden">
              {recentlyPlayed.map((song, index) => (
                <SongRow key={song.youtube_id} song={song} index={index} />
              ))}
            </div>
          </motion.section>
        )}

        {/* Quick Actions */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6"
        >
          <motion.div
            whileHover={currentSong && isPlaying ? {} : { scale: 1.05, y: -5 }}
            className="relative overflow-hidden bg-gradient-to-br from-primary-500 via-primary-600 to-purple-600 rounded-xl sm:rounded-2xl p-6 sm:p-8 text-white shadow-2xl"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
            
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4">
                <Plus className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold mb-3">Crear Playlist</h3>
              <p className="text-white/90 text-xs sm:text-sm mb-4 sm:mb-6 leading-relaxed">
                Organiza tu música favorita en listas personalizadas y compártelas con amigos
              </p>
              <button className="bg-white/20 backdrop-blur-sm text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl font-semibold hover:bg-white/30 transition-all duration-300 border border-white/20 text-sm sm:text-base">
                Crear ahora
              </button>
            </div>
          </motion.div>
          
          <motion.div
            whileHover={{ scale: 1.05, y: -5 }}
            className="relative overflow-hidden bg-gradient-to-br from-purple-500 via-pink-500 to-rose-500 rounded-xl sm:rounded-2xl p-6 sm:p-8 text-white shadow-2xl"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
            
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold mb-3">Explorar</h3>
              <p className="text-white/90 text-xs sm:text-sm mb-4 sm:mb-6 leading-relaxed">
                Descubre nueva música basada en tus gustos y tendencias actuales
              </p>
              <button className="bg-white/20 backdrop-blur-sm text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl font-semibold hover:bg-white/30 transition-all duration-300 border border-white/20 text-sm sm:text-base">
                Explorar
              </button>
            </div>
          </motion.div>
          
          <motion.div
            whileHover={currentSong && isPlaying ? {} : { scale: 1.05, y: -5 }}
            className="relative overflow-hidden bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 rounded-xl sm:rounded-2xl p-6 sm:p-8 text-white shadow-2xl sm:col-span-2 lg:col-span-1"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
            
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold mb-3">Favoritos</h3>
              <p className="text-white/90 text-xs sm:text-sm mb-4 sm:mb-6 leading-relaxed">
                Accede rápidamente a todas tus canciones favoritas en un solo lugar
              </p>
              <button className="bg-white/20 backdrop-blur-sm text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl font-semibold hover:bg-white/30 transition-all duration-300 border border-white/20 text-sm sm:text-base">
                Ver favoritos
              </button>
            </div>
          </motion.div>
        </motion.section>
      </div>
    </div>
  );
};

export default Home;
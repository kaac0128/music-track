import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Shuffle,
  Heart,
  MoreHorizontal,
  Loader2,
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useFavoritesStore } from '../store/favoritesStore';

const Player: React.FC = () => {
  const {
    currentSong,
    isPlaying,
    isLoading,
    volume,
    currentTime,
    duration,
    shuffle,
    repeat,
    play,
    pause,
    togglePlayPause,
    setVolume,
    seekTo,
    nextSong,
    previousSong,
    toggleShuffle,
    toggleRepeat,
    setAudioRef,
    updateTime,
    setLoading,
  } = usePlayerStore();

  const { toggleFavorite, isFavorite, loadFavorites } = useFavoritesStore();
  const isCurrentSongFavorite = currentSong ? isFavorite(currentSong.youtube_id) : false;

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [previousVolume, setPreviousVolume] = useState(volume);
  const [isDragging, setIsDragging] = useState(false);

  // Cargar favoritos al montar el componente
  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  // Configurar el elemento de audio
  useEffect(() => {
    if (audioRef.current) {
      setAudioRef(audioRef.current);
      
      const audio = audioRef.current;
      
      const handleTimeUpdate = () => {
        if (!isDragging) {
          updateTime(audio.currentTime, audio.duration || 0);
        }
      };
      
      const handleLoadedMetadata = () => {
        updateTime(audio.currentTime, audio.duration || 0);
        setLoading(false);
      };
      
      const handleEnded = () => {
        if (repeat === 'one') {
          audio.currentTime = 0;
          audio.play();
        } else {
          nextSong();
        }
      };
      
      const handleError = () => {
        setLoading(false);
        console.error('Error cargando audio');
      };
      
      const handleLoadStart = () => {
        setLoading(true);
      };
      
      const handleCanPlay = () => {
        setLoading(false);
      };
      
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);
      audio.addEventListener('loadstart', handleLoadStart);
      audio.addEventListener('canplay', handleCanPlay);
      
      return () => {
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
        audio.removeEventListener('loadstart', handleLoadStart);
        audio.removeEventListener('canplay', handleCanPlay);
      };
    }
  }, [audioRef.current, isDragging, repeat, nextSong, updateTime, setLoading, setAudioRef]);

  // Formatear tiempo
  const formatTime = (time: number): string => {
    if (isNaN(time)) return '0:00';
    
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Manejar cambio de volumen
  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (newVolume > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  // Toggle mute
  const toggleMute = () => {
    if (isMuted) {
      setVolume(previousVolume);
      setIsMuted(false);
    } else {
      setPreviousVolume(volume);
      setVolume(0);
      setIsMuted(true);
    }
  };

  // Manejar seek
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newTime = percent * duration;
    seekTo(newTime);
  };

  if (!currentSong) return null;

  return (
    <>
      <audio ref={audioRef} preload="metadata" />
      
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-r from-white via-gray-50 to-white dark:from-dark-800 dark:via-dark-750 dark:to-dark-800 border-t border-gray-200 dark:border-dark-700 px-4 py-3 backdrop-blur-sm shadow-lg"
      >
        {/* Desktop Layout */}
        <div className="hidden lg:flex items-center justify-between max-w-screen-xl mx-auto">
          {/* Song Info */}
          <div className="flex items-center space-x-4 min-w-0 flex-1">
            <div className="relative group">
              <img
                src={currentSong.thumbnail_url || '/placeholder-album.jpg'}
                alt={currentSong.title}
                className="w-14 h-14 rounded-lg object-cover shadow-md group-hover:shadow-xl transition-all duration-300 group-hover:scale-105"
              />
              {isLoading && (
                <div className="absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center">
                  <Loader2 className={`w-5 h-5 text-white ${
                    isPlaying ? 'animate-pulse' : 'animate-spin'
                  }`} />
                </div>
              )}
            </div>
            
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {currentSong.title}
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {currentSong.channel}
              </p>
            </div>
            
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => currentSong && toggleFavorite(currentSong)}
              className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 hover:shadow-md group"
              title={isCurrentSongFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
            >
              <Heart className={`w-4 h-4 transition-colors ${
                isCurrentSongFavorite 
                  ? 'text-red-500 fill-red-500' 
                  : 'text-gray-500 dark:text-gray-400 group-hover:text-red-500'
              }`} />
            </motion.button>
          </div>

          {/* Player Controls */}
          <div className="flex flex-col items-center space-y-2 flex-1 max-w-md">
            {/* Control Buttons */}
            <div className="flex items-center space-x-4">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleShuffle}
                className={`p-2 rounded-full transition-all duration-200 hover:shadow-md ${
                  shuffle
                    ? 'text-primary-500 bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/10'
                }`}
              >
                <Shuffle className="w-4 h-4" />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={previousSong}
                className="p-2 rounded-full text-gray-700 dark:text-gray-300 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/10 transition-all duration-200 hover:shadow-md"
              >
                <SkipBack className="w-5 h-5" />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={togglePlayPause}
                disabled={isLoading}
                className="p-3 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white rounded-full transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
              >
                {isLoading ? (
                  <Loader2 className={`w-6 h-6 ${
                    isPlaying ? 'animate-pulse' : 'animate-spin'
                  }`} />
                ) : isPlaying ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6 ml-0.5" />
                )}
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={nextSong}
                className="p-2 rounded-full text-gray-700 dark:text-gray-300 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/10 transition-all duration-200 hover:shadow-md"
              >
                <SkipForward className="w-5 h-5" />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleRepeat}
                className={`p-2 rounded-full transition-all duration-200 hover:shadow-md ${
                  repeat !== 'none'
                    ? 'text-primary-500 bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/10'
                }`}
              >
                <Repeat className="w-4 h-4" />
                {repeat === 'one' && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-primary-500 rounded-full"></span>
                )}
              </motion.button>
            </div>

            {/* Progress Bar */}
            <div className="flex items-center space-x-3 w-full">
              <span className="text-xs text-gray-500 dark:text-gray-400 min-w-[35px] font-mono">
                {formatTime(currentTime)}
              </span>
              
              <div className="flex-1 relative group">
                <div 
                  className="h-1 bg-gray-200 dark:bg-dark-600 rounded-full cursor-pointer group-hover:h-1.5 transition-all duration-200"
                  onClick={handleSeek}
                >
                  <div 
                    className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full transition-all duration-150 relative"
                    style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                  >
                    <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-primary-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg"></div>
                  </div>
                </div>
              </div>
              
              <span className="text-xs text-gray-500 dark:text-gray-400 min-w-[35px] font-mono">
                {formatTime(duration)}
              </span>
            </div>
          </div>

          {/* Volume Control */}
          <div className="flex items-center space-x-3 flex-1 justify-end">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggleMute}
              className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/10 transition-all duration-200 hover:shadow-md"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </motion.button>
            
            <div className="flex items-center space-x-2 w-24 group">
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="flex-1 h-1 bg-gray-200 dark:bg-dark-600 rounded-full appearance-none cursor-pointer group-hover:h-1.5 transition-all duration-200"
                style={{
                  background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${volume * 100}%, #e5e7eb ${volume * 100}%, #e5e7eb 100%)`
                }}
              />
            </div>
            
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/10 transition-all duration-200 hover:shadow-md"
            >
              <MoreHorizontal className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        {/* Mobile Layout */}
        <div className="lg:hidden space-y-3">
          {/* Song Info & Heart Button */}
          <div className="flex items-center space-x-3">
            <div className="relative group">
              <img
                src={currentSong.thumbnail_url || '/placeholder-album.jpg'}
                alt={currentSong.title}
                className="w-12 h-12 rounded-lg object-cover shadow-md"
              />
              {isLoading && (
                <div className="absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center">
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                </div>
              )}
            </div>
            
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {currentSong.title}
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {currentSong.channel}
              </p>
            </div>
            
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => currentSong && toggleFavorite(currentSong)}
              className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 group"
              title={isCurrentSongFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
            >
              <Heart className={`w-4 h-4 transition-colors ${
                isCurrentSongFavorite 
                  ? 'text-red-500 fill-red-500' 
                  : 'text-gray-500 dark:text-gray-400 group-hover:text-red-500'
              }`} />
            </motion.button>
          </div>

          {/* Progress Bar */}
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500 dark:text-gray-400 min-w-[35px] font-mono">
              {formatTime(currentTime)}
            </span>
            
            <div className="flex-1 relative group">
              <div 
                className="h-1 bg-gray-200 dark:bg-dark-600 rounded-full cursor-pointer"
                onClick={handleSeek}
              >
                <div 
                  className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full transition-all duration-150 relative"
                  style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                >
                  <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-primary-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg"></div>
                </div>
              </div>
            </div>
            
            <span className="text-xs text-gray-500 dark:text-gray-400 min-w-[35px] font-mono">
              {formatTime(duration)}
            </span>
          </div>

          {/* Control Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleShuffle}
                className={`p-2 rounded-full transition-all duration-200 ${shuffle ? 'text-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'text-gray-500 dark:text-gray-400'}`}
              >
                <Shuffle className="w-4 h-4" />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleRepeat}
                className={`p-2 rounded-full transition-all duration-200 relative ${repeat !== 'none' ? 'text-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'text-gray-500 dark:text-gray-400'}`}
              >
                <Repeat className="w-4 h-4" />
                {repeat === 'one' && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-primary-500 rounded-full"></span>
                )}
              </motion.button>
            </div>

            {/* Main Controls */}
            <div className="flex items-center space-x-4">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={previousSong}
                className="p-2 rounded-full text-gray-700 dark:text-gray-300 hover:text-primary-500 transition-all duration-200"
              >
                <SkipBack className="w-5 h-5" />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={togglePlayPause}
                disabled={isLoading}
                className="p-3 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white rounded-full transition-all duration-200 disabled:opacity-50 shadow-lg"
              >
                {isLoading ? (
                  <Loader2 className={`w-6 h-6 ${
                    isPlaying ? 'animate-pulse' : 'animate-spin'
                  }`} />
                ) : isPlaying ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6 ml-0.5" />
                )}
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={nextSong}
                className="p-2 rounded-full text-gray-700 dark:text-gray-300 hover:text-primary-500 transition-all duration-200"
              >
                <SkipForward className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Volume & More */}
            <div className="flex items-center space-x-2">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleMute}
                className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:text-primary-500 transition-all duration-200"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </motion.button>
              
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:text-primary-500 transition-all duration-200"
              >
                <MoreHorizontal className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
};

export default Player;
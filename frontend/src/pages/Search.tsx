import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search as SearchIcon, Play, Pause, Clock, X, TrendingUp, Heart, Plus } from 'lucide-react';
import { usePlayerStore, useIsCurrentSong, useIsPlaying, Song } from '../store/playerStore';
import { useFavoritesStore, useIsFavorite } from '../store/favoritesStore';
import axios from 'axios';
import { debounce } from 'lodash';

interface SearchResult {
  results: Song[];
  total_results: number;
}

const Search: React.FC = () => {
  const { currentSong, playSong, togglePlayPause } = usePlayerStore();
  const { loadFavorites, toggleFavorite } = useFavoritesStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Cargar búsquedas recientes del localStorage y favoritos
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
    // Cargar favoritos al montar el componente
    loadFavorites();
  }, [loadFavorites]);

  // Función de búsqueda con debounce
  const debouncedSearch = useCallback(
    debounce(async (searchQuery: string) => {
      if (!searchQuery.trim()) {
        setResults([]);
        setHasSearched(false);
        return;
      }

      setLoading(true);
      try {
        const response = await axios.post<SearchResult>('http://localhost:8000/api/search', {
          query: searchQuery,
          max_results: 5
        });
        
        setResults(response.data.results || []);
        setHasSearched(true);
        
        // Guardar en búsquedas recientes
        setRecentSearches(prev => {
          const updatedRecent = [searchQuery, ...prev.filter(s => s !== searchQuery)].slice(0, 5);
          localStorage.setItem('recentSearches', JSON.stringify(updatedRecent));
          return updatedRecent;
        });
        
      } catch (error) {
        console.error('Error searching:', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300),
    []
  );

  // Función para obtener sugerencias
  const fetchSuggestions = useCallback(
    debounce(async (searchQuery: string) => {
      if (!searchQuery.trim() || searchQuery.length < 2) {
        setSuggestions([]);
        return;
      }

      try {
        const response = await axios.get(`http://localhost:8000/api/search/suggestions?q=${encodeURIComponent(searchQuery)}`);
        setSuggestions(response.data.suggestions || []);
      } catch (error) {
        console.error('Error fetching suggestions:', error);
        setSuggestions([]);
      }
    }, 300),
    []
  );

  // Función de búsqueda inmediata (para Enter)
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setShowSuggestions(false);
    try {
      const response = await axios.post<SearchResult>('http://localhost:8000/api/search', {
        query: searchQuery,
        max_results: 5
      });
      
      setResults(response.data.results || []);
      setHasSearched(true);
      
      // Guardar en búsquedas recientes
      setRecentSearches(prev => {
        const updatedRecent = [searchQuery, ...prev.filter(s => s !== searchQuery)].slice(0, 5);
        localStorage.setItem('recentSearches', JSON.stringify(updatedRecent));
        return updatedRecent;
      });
      
    } catch (error) {
      console.error('Error searching:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Manejar cambio en el input de búsqueda
  const handleSearchChange = (value: string) => {
    setQuery(value);
    setShowSuggestions(true);
    
    if (value.trim()) {
      fetchSuggestions(value);
      debouncedSearch(value);
    } else {
      setSuggestions([]);
      setResults([]);
      setHasSearched(false);
    }
  };

  // Manejar tecla Enter
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      performSearch(query);
    }
  };

  // Manejar selección de sugerencia
  const handleSuggestionSelect = (suggestion: string) => {
    setQuery(suggestion);
    setShowSuggestions(false);
    debouncedSearch(suggestion);
  };

  // Manejar reproducción de canción
  const handlePlaySong = useCallback((song: Song) => {
    if (currentSong?.youtube_id === song.youtube_id) {
      togglePlayPause();
    } else {
      playSong({ ...song, duration: typeof song.duration === 'string' ? parseFloat(song.duration) : song.duration || 0 });
    }
  }, [currentSong?.youtube_id, togglePlayPause, playSong]);

  // Limpiar búsqueda
  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setHasSearched(false);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  // Manejar toggle de favorito
  const handleToggleFavorite = useCallback(async (song: Song, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await toggleFavorite(song);
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  }, [toggleFavorite]);

  // Componente de resultado de búsqueda
  const SearchResultItem: React.FC<{ song: Song; index: number }> = React.memo(({ song, index }) => {
    const isCurrentSong = useIsCurrentSong(song.youtube_id);
    const isPlaying = useIsPlaying();
    const { isLoading } = usePlayerStore();
    const isFavorite = useIsFavorite(song.youtube_id);
    const isCurrentlyPlaying = isCurrentSong && isPlaying;
    const isCurrentlyLoading = isCurrentSong && isLoading;

    return (
      <motion.div
        initial={false}
        whileHover={{ scale: 1.02, y: -2 }}
        className="group flex items-center space-x-3 md:space-x-4 p-3 md:p-4 rounded-xl hover:bg-gradient-to-r hover:from-gray-50 hover:to-white dark:hover:from-dark-700 dark:hover:to-dark-600 transition-all duration-300 cursor-pointer hover:shadow-lg border border-transparent hover:border-gray-200 dark:hover:border-dark-500"
        onClick={() => !isCurrentlyLoading && handlePlaySong(song)}
      >
        <div className="relative group/image flex-shrink-0">
          <img
            src={song.thumbnail_url}
            alt={song.title}
            className="w-12 h-12 md:w-16 md:h-16 rounded-xl object-cover shadow-md group-hover:shadow-xl transition-all duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded-xl transition-all duration-300 flex items-center justify-center backdrop-blur-sm">
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation();
                if (!isCurrentlyLoading) handlePlaySong(song);
              }}
              disabled={isCurrentlyLoading}
              className={`opacity-0 group-hover:opacity-100 transition-all duration-300 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white rounded-full p-2.5 shadow-lg ${
                isCurrentlyLoading ? 'cursor-not-allowed opacity-50' : ''
              }`}
            >
              {isCurrentlyLoading ? (
                <div className={`w-5 h-5 border-2 border-white border-t-transparent rounded-full ${
                  isCurrentlyPlaying ? 'animate-pulse' : 'animate-spin'
                }`} />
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
            {song.title}
          </h3>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 truncate mt-1 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors duration-300">
            {song.channel}
          </p>
          <div className="flex items-center space-x-2 md:space-x-4 mt-1 md:mt-2 text-xs text-gray-400 dark:text-gray-500">
            <span className="flex items-center space-x-1">
              <Clock className="w-3 h-3" />
              <span>{song.duration}</span>
            </span>
            {song.view_count && (
              <span className="hidden sm:inline">{song.view_count} visualizaciones</span>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-1 md:space-x-2 flex-shrink-0">
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => handleToggleFavorite(song, e)}
            className={`${isFavorite ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-all duration-300 p-1.5 md:p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full hover:text-red-500 group/heart`}
            title={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
          >
            <Heart className={`w-3.5 h-3.5 md:w-4 md:h-4 transition-colors ${
              isFavorite 
                ? 'text-red-500 fill-red-500' 
                : 'text-gray-400 group-hover/heart:text-red-500'
            }`} />
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="opacity-0 group-hover:opacity-100 transition-all duration-300 p-1.5 md:p-2 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-full hover:text-primary-500 group/plus"
            title="Agregar a playlist"
          >
            <Plus className="w-3.5 h-3.5 md:w-4 md:h-4 text-gray-400 group-hover/plus:text-primary-500 transition-colors" />
          </motion.button>
        </div>
      </motion.div>
    );
  }, (prevProps, nextProps) => {
    // Solo re-renderizar si las props realmente cambiaron
    return prevProps.song.youtube_id === nextProps.song.youtube_id && 
           prevProps.index === nextProps.index;
  });

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      {/* Search Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 md:mb-8"
      >
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Buscar Música
        </h1>
        <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">
          Encuentra tu música favorita en YouTube
        </p>
      </motion.div>

      {/* Search Input */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="relative mb-6 md:mb-8"
      >
        <div className="relative">
          <SearchIcon className="absolute left-3 md:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 md:w-5 md:h-5" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyPress={handleKeyPress}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Buscar canciones, artistas o álbumes... (Presiona Enter para buscar)"
            className="w-full pl-10 md:pl-12 pr-10 md:pr-12 py-3 md:py-4 bg-white dark:bg-dark-800 border border-gray-200 dark:border-dark-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-sm md:text-base"
          />
          {query && (
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={clearSearch}
              className="absolute right-3 md:right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full p-1 transition-all duration-200"
            >
              <X className="w-4 h-4 md:w-5 md:h-5" />
            </motion.button>
          )}
        </div>

        {/* Suggestions Dropdown */}
        {showSuggestions && (suggestions.length > 0 || recentSearches.length > 0) && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-dark-800 border border-gray-200 dark:border-dark-600 rounded-xl shadow-lg z-10 max-h-64 overflow-y-auto">
            {suggestions.length > 0 && (
              <div className="p-2">
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide px-3 py-2">
                  Sugerencias
                </h4>
                {suggestions.map((suggestion, index) => (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.02, x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSuggestionSelect(suggestion)}
                    className="w-full text-left px-3 py-2 hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100 dark:hover:from-primary-900/20 dark:hover:to-primary-800/20 rounded-lg transition-all duration-200 text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 hover:shadow-sm"
                  >
                    <div className="flex items-center space-x-3">
                      <SearchIcon className="w-4 h-4 text-gray-400" />
                      <span className="truncate">{suggestion}</span>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
            
            {recentSearches.length > 0 && !query && (
              <div className="p-2 border-t border-gray-100 dark:border-dark-700">
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide px-3 py-2">
                  Búsquedas recientes
                </h4>
                {recentSearches.map((search, index) => (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.02, x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSuggestionSelect(search)}
                    className="w-full text-left px-3 py-2 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 dark:hover:from-dark-600 dark:hover:to-dark-500 rounded-lg transition-all duration-200 text-gray-900 dark:text-white hover:text-gray-700 dark:hover:text-gray-200 hover:shadow-sm"
                  >
                    <div className="flex items-center space-x-3">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="truncate">{search}</span>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
          <span className="ml-3 text-gray-600 dark:text-gray-400">Buscando...</span>
        </div>
      )}

      {/* Search Results */}
      {hasSearched && !loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {results.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Resultados para "{query}"
                </h2>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {results.length} resultados
                </span>
              </div>
              
              <div className="bg-white dark:bg-dark-800 rounded-xl border border-gray-100 dark:border-dark-600 divide-y divide-gray-100 dark:divide-dark-700">
                {results.map((song, index) => (
                  <SearchResultItem key={song.youtube_id} song={song} index={index} />
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <SearchIcon className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No se encontraron resultados
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Intenta con otros términos de búsqueda
              </p>
            </div>
          )}
        </motion.div>
      )}

      {/* Empty State */}
      {!hasSearched && !loading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-center py-12"
        >
          <SearchIcon className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
          <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
            Comienza a buscar
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-8">
            Escribe el nombre de una canción, artista o álbum para comenzar
          </p>
          
          {recentSearches.length > 0 && (
            <div className="max-w-md mx-auto">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Búsquedas recientes
              </h4>
              <div className="flex flex-wrap gap-2 justify-center">
                {recentSearches.map((search, index) => (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSuggestionSelect(search)}
                    className="px-3 py-1 bg-gradient-to-r from-gray-100 to-gray-200 dark:from-dark-700 dark:to-dark-600 text-gray-700 dark:text-gray-300 rounded-full text-sm hover:from-primary-100 hover:to-primary-200 dark:hover:from-primary-900/30 dark:hover:to-primary-800/30 hover:text-primary-700 dark:hover:text-primary-300 transition-all duration-200 hover:shadow-md"
                  >
                    {search}
                  </motion.button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default Search;
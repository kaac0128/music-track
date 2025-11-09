import { create } from 'zustand';
import { FavoritesService, FavoriteResponse } from '../services/favoritesService';
import { Song } from './playerStore';

interface FavoritesState {
  favorites: FavoriteResponse[];
  favoritesMap: Map<string, FavoriteResponse>; // youtube_id -> favorite
  loading: boolean;
  error: string | null;
  
  // Actions
  loadFavorites: () => Promise<void>;
  addFavorite: (song: Song) => Promise<void>;
  removeFavorite: (youtubeId: string) => Promise<void>;
  toggleFavorite: (song: Song) => Promise<void>;
  isFavorite: (youtubeId: string) => boolean;
  clearError: () => void;
}

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  favorites: [],
  favoritesMap: new Map(),
  loading: false,
  error: null,

  loadFavorites: async () => {
    set({ loading: true, error: null });
    try {
      const favorites = await FavoritesService.getFavorites();
      const favoritesMap = new Map<string, FavoriteResponse>();
      
      favorites.forEach(favorite => {
        favoritesMap.set(favorite.youtube_id, favorite);
      });
      
      set({ favorites, favoritesMap, loading: false });
    } catch (error) {
      console.error('Error loading favorites:', error);
      set({ 
        error: 'Error al cargar favoritos', 
        loading: false 
      });
    }
  },

  addFavorite: async (song: Song) => {
    set({ loading: true, error: null });
    try {
      const favorite = await FavoritesService.addFavorite(song);
      const { favorites, favoritesMap } = get();
      
      const newFavorites = [favorite, ...favorites];
      const newFavoritesMap = new Map(favoritesMap);
      newFavoritesMap.set(favorite.youtube_id, favorite);
      
      set({ 
        favorites: newFavorites, 
        favoritesMap: newFavoritesMap, 
        loading: false 
      });
    } catch (error: any) {
      console.error('Error adding favorite:', error);
      const errorMessage = error.response?.data?.detail || 'Error al agregar a favoritos';
      set({ 
        error: errorMessage, 
        loading: false 
      });
      throw error;
    }
  },

  removeFavorite: async (youtubeId: string) => {
    set({ loading: true, error: null });
    try {
      await FavoritesService.removeFavoriteByYouTubeId(youtubeId);
      const { favorites, favoritesMap } = get();
      
      const newFavorites = favorites.filter(fav => fav.youtube_id !== youtubeId);
      const newFavoritesMap = new Map(favoritesMap);
      newFavoritesMap.delete(youtubeId);
      
      set({ 
        favorites: newFavorites, 
        favoritesMap: newFavoritesMap, 
        loading: false 
      });
    } catch (error: any) {
      console.error('Error removing favorite:', error);
      const errorMessage = error.response?.data?.detail || 'Error al eliminar de favoritos';
      set({ 
        error: errorMessage, 
        loading: false 
      });
      throw error;
    }
  },

  toggleFavorite: async (song: Song) => {
    const { isFavorite, addFavorite, removeFavorite } = get();
    
    if (isFavorite(song.youtube_id)) {
      await removeFavorite(song.youtube_id);
    } else {
      await addFavorite(song);
    }
  },

  isFavorite: (youtubeId: string) => {
    const { favoritesMap } = get();
    return favoritesMap.has(youtubeId);
  },

  clearError: () => {
    set({ error: null });
  }
}));

// Hook personalizado para verificar si una canción es favorita
export const useIsFavorite = (youtubeId: string) => {
  return useFavoritesStore(state => state.isFavorite(youtubeId));
};

// Hook personalizado para obtener el estado de carga
export const useFavoritesLoading = () => {
  return useFavoritesStore(state => state.loading);
};

// Hook personalizado para obtener errores
export const useFavoritesError = () => {
  return useFavoritesStore(state => state.error);
};
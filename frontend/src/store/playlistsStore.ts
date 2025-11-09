import { create } from 'zustand';
import { PlaylistsService, PlaylistResponse, PlaylistCreate, PlaylistSongResponse } from '../services/playlistsService';
import { Song } from './playerStore';

interface PlaylistsState {
  playlists: PlaylistResponse[];
  currentPlaylist: PlaylistResponse | null;
  currentPlaylistSongs: PlaylistSongResponse[];
  loading: boolean;
  error: string | null;
  
  // Actions
  loadPlaylists: () => Promise<void>;
  createPlaylist: (playlist: PlaylistCreate) => Promise<PlaylistResponse>;
  deletePlaylist: (playlistId: number) => Promise<void>;
  loadPlaylist: (playlistId: number) => Promise<void>;
  loadPlaylistSongs: (playlistId: number) => Promise<void>;
  updatePlaylist: (playlistId: number, updates: { name?: string; description?: string }) => Promise<void>;
  addSongToPlaylist: (playlistId: number, song: Song) => Promise<void>;
  removeSongFromPlaylist: (playlistId: number, songId: number) => Promise<void>;
  clearCurrentPlaylist: () => void;
  clearError: () => void;
}

export const usePlaylistsStore = create<PlaylistsState>((set, get) => ({
  playlists: [],
  currentPlaylist: null,
  currentPlaylistSongs: [],
  loading: false,
  error: null,

  loadPlaylists: async () => {
    set({ loading: true, error: null });
    try {
      const playlists = await PlaylistsService.getPlaylists();
      set({ playlists, loading: false });
    } catch (error: any) {
      console.error('Error loading playlists:', error);
      const errorMessage = error.response?.data?.detail || 'Error al cargar playlists';
      set({ 
        error: errorMessage, 
        loading: false 
      });
    }
  },

  createPlaylist: async (playlist: PlaylistCreate) => {
    set({ loading: true, error: null });
    try {
      const newPlaylist = await PlaylistsService.createPlaylist(playlist);
      const { playlists } = get();
      
      set({ 
        playlists: [newPlaylist, ...playlists], 
        loading: false 
      });
      
      return newPlaylist;
    } catch (error: any) {
      console.error('Error creating playlist:', error);
      const errorMessage = error.response?.data?.detail || 'Error al crear playlist';
      set({ 
        error: errorMessage, 
        loading: false 
      });
      throw error;
    }
  },

  deletePlaylist: async (playlistId: number) => {
    set({ loading: true, error: null });
    try {
      await PlaylistsService.deletePlaylist(playlistId);
      const { playlists, currentPlaylist } = get();
      
      const newPlaylists = playlists.filter(playlist => playlist.id !== playlistId);
      const newCurrentPlaylist = currentPlaylist?.id === playlistId ? null : currentPlaylist;
      
      set({ 
        playlists: newPlaylists, 
        currentPlaylist: newCurrentPlaylist,
        currentPlaylistSongs: newCurrentPlaylist ? get().currentPlaylistSongs : [],
        loading: false 
      });
    } catch (error: any) {
      console.error('Error deleting playlist:', error);
      const errorMessage = error.response?.data?.detail || 'Error al eliminar playlist';
      set({ 
        error: errorMessage, 
        loading: false 
      });
      throw error;
    }
  },

  loadPlaylist: async (playlistId: number) => {
    set({ loading: true, error: null });
    try {
      const playlist = await PlaylistsService.getPlaylist(playlistId);
      set({ currentPlaylist: playlist, loading: false });
    } catch (error: any) {
      console.error('Error loading playlist:', error);
      const errorMessage = error.response?.data?.detail || 'Error al cargar playlist';
      set({ 
        error: errorMessage, 
        loading: false 
      });
    }
  },

  loadPlaylistSongs: async (playlistId: number) => {
    set({ loading: true, error: null });
    try {
      const songs = await PlaylistsService.getPlaylistSongs(playlistId);
      set({ currentPlaylistSongs: songs, loading: false });
    } catch (error: any) {
      console.error('Error loading playlist songs:', error);
      const errorMessage = error.response?.data?.detail || 'Error al cargar canciones de la playlist';
      set({ 
        error: errorMessage, 
        loading: false 
      });
    }
  },

  addSongToPlaylist: async (playlistId: number, song: Song) => {
    set({ loading: true, error: null });
    try {
      const playlistSong = await PlaylistsService.addSongFromPlayerToPlaylist(playlistId, song);
      const { currentPlaylistSongs, currentPlaylist, playlists } = get();
      
      // Actualizar canciones de la playlist actual si coincide
      if (currentPlaylist?.id === playlistId) {
        set({ 
          currentPlaylistSongs: [...currentPlaylistSongs, playlistSong]
        });
      }
      
      // Actualizar el conteo de canciones en la lista de playlists
      const updatedPlaylists = playlists.map(playlist => 
        playlist.id === playlistId 
          ? { ...playlist, song_count: playlist.song_count + 1 }
          : playlist
      );
      
      set({ 
        playlists: updatedPlaylists,
        loading: false 
      });
    } catch (error: any) {
      console.error('Error adding song to playlist:', error);
      const errorMessage = error.response?.data?.detail || 'Error al agregar canción a la playlist';
      set({ 
        error: errorMessage, 
        loading: false 
      });
      throw error;
    }
  },

  removeSongFromPlaylist: async (playlistId: number, songId: number) => {
    set({ loading: true, error: null });
    try {
      await PlaylistsService.removeSongFromPlaylist(playlistId, songId);
      const { currentPlaylistSongs, currentPlaylist, playlists } = get();
      
      // Actualizar canciones de la playlist actual si coincide
      if (currentPlaylist?.id === playlistId) {
        const newSongs = currentPlaylistSongs.filter(song => song.id !== songId);
        set({ currentPlaylistSongs: newSongs });
      }
      
      // Actualizar el conteo de canciones en la lista de playlists
      const updatedPlaylists = playlists.map(playlist => 
        playlist.id === playlistId 
          ? { ...playlist, song_count: Math.max(0, playlist.song_count - 1) }
          : playlist
      );
      
      set({ 
        playlists: updatedPlaylists,
        loading: false 
      });
    } catch (error: any) {
      console.error('Error removing song from playlist:', error);
      const errorMessage = error.response?.data?.detail || 'Error al eliminar canción de la playlist';
      set({ 
        error: errorMessage, 
        loading: false 
      });
      throw error;
    }
  },

  updatePlaylist: async (playlistId: number, updates: { name?: string; description?: string }) => {
    set({ loading: true, error: null });
    try {
      const updatedPlaylist = await PlaylistsService.updatePlaylist(playlistId, updates);
      const { playlists, currentPlaylist } = get();
      
      // Update playlists array
      const updatedPlaylists = playlists.map(playlist => 
        playlist.id === playlistId ? updatedPlaylist : playlist
      );
      
      // Update current playlist if it matches
      const newCurrentPlaylist = currentPlaylist?.id === playlistId ? updatedPlaylist : currentPlaylist;
      
      set({ 
        playlists: updatedPlaylists,
        currentPlaylist: newCurrentPlaylist,
        loading: false 
      });
    } catch (error: any) {
      console.error('Error updating playlist:', error);
      const errorMessage = error.response?.data?.detail || 'Error al actualizar playlist';
      set({ 
        error: errorMessage, 
        loading: false 
      });
      throw error;
    }
  },

  clearCurrentPlaylist: () => {
    set({ 
      currentPlaylist: null, 
      currentPlaylistSongs: [] 
    });
  },

  clearError: () => {
    set({ error: null });
  }
}));

// Hooks personalizados
export const usePlaylistsLoading = () => {
  return usePlaylistsStore(state => state.loading);
};

export const usePlaylistsError = () => {
  return usePlaylistsStore(state => state.error);
};

export const useCurrentPlaylist = () => {
  return usePlaylistsStore(state => state.currentPlaylist);
};

export const useCurrentPlaylistSongs = () => {
  return usePlaylistsStore(state => state.currentPlaylistSongs);
};
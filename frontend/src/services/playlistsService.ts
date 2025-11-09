import axios from 'axios';
import { Song } from '../store/playerStore';
import { getAuthHeaders } from '../store/authStore';

const API_BASE_URL = 'http://localhost:8000/api';

export interface PlaylistCreate {
  name: string;
  description?: string;
}

export interface PlaylistResponse {
  id: number;
  name: string;
  description?: string;
  created_at: string;
  song_count: number;
}

export interface PlaylistSongAdd {
  youtube_id: string;
  title: string;
  channel: string;
  duration?: number;
  thumbnail_url?: string;
}

export interface PlaylistSongResponse {
  id: number;
  youtube_id: string;
  title: string;
  channel: string;
  duration?: number;
  thumbnail_url?: string;
  position: number;
  added_at: string;
}

export class PlaylistsService {
  // Crear nueva playlist
  static async createPlaylist(playlist: PlaylistCreate): Promise<PlaylistResponse> {
    const response = await axios.post<PlaylistResponse>(
      `${API_BASE_URL}/playlists`,
      playlist,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Obtener todas las playlists del usuario
  static async getPlaylists(): Promise<PlaylistResponse[]> {
    const response = await axios.get<PlaylistResponse[]>(
      `${API_BASE_URL}/playlists`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Obtener una playlist específica
  static async getPlaylist(playlistId: number): Promise<PlaylistResponse> {
    const response = await axios.get<PlaylistResponse>(
      `${API_BASE_URL}/playlists/${playlistId}`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Agregar canción a playlist
  static async addSongToPlaylist(playlistId: number, song: PlaylistSongAdd): Promise<PlaylistSongResponse> {
    const response = await axios.post<PlaylistSongResponse>(
      `${API_BASE_URL}/playlists/${playlistId}/songs`,
      song,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Obtener canciones de una playlist
  static async getPlaylistSongs(playlistId: number): Promise<PlaylistSongResponse[]> {
    const response = await axios.get<PlaylistSongResponse[]>(
      `${API_BASE_URL}/playlists/${playlistId}/songs`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Eliminar playlist
  static async deletePlaylist(playlistId: number): Promise<{ message: string }> {
    const response = await axios.delete<{ message: string }>(
      `${API_BASE_URL}/playlists/${playlistId}`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Eliminar canción de playlist
  static async removeSongFromPlaylist(playlistId: number, songId: number): Promise<{ message: string }> {
    const response = await axios.delete<{ message: string }>(
      `${API_BASE_URL}/playlists/${playlistId}/songs/${songId}`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Actualizar playlist
  static async updatePlaylist(playlistId: number, updates: { name?: string; description?: string }): Promise<PlaylistResponse> {
    const response = await axios.put<PlaylistResponse>(
      `${API_BASE_URL}/playlists/${playlistId}`,
      updates,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Agregar canción desde Song a playlist
  static async addSongFromPlayerToPlaylist(playlistId: number, song: Song): Promise<PlaylistSongResponse> {
    const playlistSong: PlaylistSongAdd = {
      youtube_id: song.youtube_id,
      title: song.title,
      channel: song.channel,
      duration: typeof song.duration === 'string' ? parseFloat(song.duration) : song.duration,
      thumbnail_url: song.thumbnail_url
    };

    return this.addSongToPlaylist(playlistId, playlistSong);
  }
}
import axios from 'axios';
import { Song } from '../store/playerStore';
import { getAuthHeaders } from '../store/authStore';

const API_BASE_URL = 'http://localhost:8000/api';

export interface FavoriteRequest {
  youtube_id: string;
  title: string;
  channel: string;
  duration?: number;
  thumbnail_url?: string;
}

export interface FavoriteResponse {
  id: number;
  youtube_id: string;
  title: string;
  channel: string;
  duration?: number;
  thumbnail_url?: string;
  added_at: string;
}

export class FavoritesService {
  // Agregar canción a favoritos
  static async addFavorite(song: Song): Promise<FavoriteResponse> {
    const favoriteRequest: FavoriteRequest = {
      youtube_id: song.youtube_id,
      title: song.title,
      channel: song.channel,
      duration: typeof song.duration === 'string' ? parseFloat(song.duration) : song.duration,
      thumbnail_url: song.thumbnail_url
    };

    const response = await axios.post<FavoriteResponse>(
      `${API_BASE_URL}/favorites`,
      favoriteRequest,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Obtener lista de favoritos
  static async getFavorites(limit: number = 50, offset: number = 0): Promise<FavoriteResponse[]> {
    const response = await axios.get<FavoriteResponse[]>(
      `${API_BASE_URL}/favorites?limit=${limit}&offset=${offset}`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Eliminar favorito por ID
  static async removeFavorite(favoriteId: number): Promise<{ message: string }> {
    const response = await axios.delete<{ message: string }>(
      `${API_BASE_URL}/favorites/${favoriteId}`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Eliminar favorito por YouTube ID
  static async removeFavoriteByYouTubeId(youtubeId: string): Promise<{ message: string }> {
    const response = await axios.delete<{ message: string }>(
      `${API_BASE_URL}/favorites/by-youtube-id/${youtubeId}`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Verificar si una canción está en favoritos
  static async checkFavorite(youtubeId: string): Promise<{ is_favorite: boolean; favorite_id?: number }> {
    const response = await axios.get<{ is_favorite: boolean; favorite_id?: number }>(
      `${API_BASE_URL}/favorites/check/${youtubeId}`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Obtener conteo de favoritos
  static async getFavoritesCount(): Promise<{ count: number }> {
    const response = await axios.get<{ count: number }>(
      `${API_BASE_URL}/favorites/count`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  }

  // Toggle favorito (agregar si no existe, eliminar si existe)
  static async toggleFavorite(song: Song): Promise<{ action: 'added' | 'removed'; data?: FavoriteResponse }> {
    try {
      const checkResult = await this.checkFavorite(song.youtube_id);
      
      if (checkResult.is_favorite) {
        // Si está en favoritos, eliminarlo
        await this.removeFavoriteByYouTubeId(song.youtube_id);
        return { action: 'removed' };
      } else {
        // Si no está en favoritos, agregarlo
        const favorite = await this.addFavorite(song);
        return { action: 'added', data: favorite };
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      throw error;
    }
  }
}
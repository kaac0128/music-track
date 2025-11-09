from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List
from models.schemas import (
    PlaylistCreate, PlaylistResponse, PlaylistSongAdd, 
    PlaylistSongResponse, UserResponse
)
from config.database import execute_query
from routes.auth import get_current_user_dependency
import logging
from datetime import datetime

router = APIRouter()
logger = logging.getLogger(__name__)

@router.post("/playlists", response_model=PlaylistResponse)
async def create_playlist(request: PlaylistCreate, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Crear una nueva playlist
    
    - **name**: Nombre de la playlist
    - **description**: Descripción opcional
    """
    try:
        if not request.name.strip():
            raise HTTPException(
                status_code=400,
                detail="El nombre de la playlist no puede estar vacío"
            )
        
        # Verificar si ya existe una playlist con el mismo nombre
        existing = execute_query(
            "SELECT id FROM playlists WHERE user_id = ? AND name = ?",
            (current_user.id, request.name)
        )
        
        if existing:
            raise HTTPException(
                status_code=409,
                detail="Ya tienes una playlist con ese nombre"
            )
        
        # Crear nueva playlist
        playlist_id = execute_query(
            """
            INSERT INTO playlists (user_id, name, description)
            VALUES (?, ?, ?)
            """,
            (current_user.id, request.name, request.description)
        )
        
        # Obtener la playlist creada
        playlist = execute_query(
            "SELECT * FROM playlists WHERE id = ?",
            (playlist_id,)
        )[0]
        
        logger.info(f"Playlist creada: {request.name}")
        
        return PlaylistResponse(
            id=playlist['id'],
            name=playlist['name'],
            description=playlist['description'],
            created_at=datetime.fromisoformat(playlist['created_at']),
            song_count=0
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creando playlist: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al crear playlist: {str(e)}"
        )

@router.get("/playlists", response_model=List[PlaylistResponse])
async def get_playlists(current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Obtener todas las playlists del usuario
    """
    try:
        playlists = execute_query(
            """
            SELECT p.*, COUNT(ps.id) as song_count
            FROM playlists p
            LEFT JOIN playlist_songs ps ON p.id = ps.playlist_id
            WHERE p.user_id = ?
            GROUP BY p.id
            ORDER BY p.created_at DESC
            """,
            (current_user.id,)
        )
        
        if not playlists:
            return []
        
        result = []
        for playlist in playlists:
            result.append(PlaylistResponse(
                id=playlist['id'],
                name=playlist['name'],
                description=playlist['description'],
                created_at=datetime.fromisoformat(playlist['created_at']),
                song_count=playlist['song_count']
            ))
        
        logger.info(f"Obtenidas {len(result)} playlists")
        return result
        
    except Exception as e:
        logger.error(f"Error obteniendo playlists: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener playlists: {str(e)}"
        )

@router.get("/playlists/{playlist_id}", response_model=PlaylistResponse)
async def get_playlist(playlist_id: int, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Obtener una playlist específica
    
    - **playlist_id**: ID de la playlist
    """
    try:
        playlist = execute_query(
            """
            SELECT p.*, COUNT(ps.id) as song_count
            FROM playlists p
            LEFT JOIN playlist_songs ps ON p.id = ps.playlist_id
            WHERE p.id = ? AND p.user_id = ?
            GROUP BY p.id
            """,
            (playlist_id, current_user.id)
        )
        
        if not playlist:
            raise HTTPException(
                status_code=404,
                detail="Playlist no encontrada"
            )
        
        playlist = playlist[0]
        
        return PlaylistResponse(
            id=playlist['id'],
            name=playlist['name'],
            description=playlist['description'],
            created_at=datetime.fromisoformat(playlist['created_at']),
            song_count=playlist['song_count']
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error obteniendo playlist: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener playlist: {str(e)}"
        )

@router.put("/playlists/{playlist_id}", response_model=PlaylistResponse)
async def update_playlist(playlist_id: int, request: PlaylistCreate, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Actualizar una playlist
    
    - **playlist_id**: ID de la playlist
    - **name**: Nuevo nombre de la playlist
    - **description**: Nueva descripción de la playlist
    """
    try:
        # Verificar que la playlist existe y pertenece al usuario
        playlist = execute_query(
            "SELECT id FROM playlists WHERE id = ? AND user_id = ?",
            (playlist_id, current_user.id)
        )
        
        if not playlist:
            raise HTTPException(
                status_code=404,
                detail="Playlist no encontrada"
            )
        
        if not request.name.strip():
            raise HTTPException(
                status_code=400,
                detail="El nombre de la playlist no puede estar vacío"
            )
        
        # Verificar si ya existe otra playlist con el mismo nombre
        existing = execute_query(
            "SELECT id FROM playlists WHERE user_id = ? AND name = ? AND id != ?",
            (current_user.id, request.name, playlist_id)
        )
        
        if existing:
            raise HTTPException(
                status_code=409,
                detail="Ya tienes una playlist con ese nombre"
            )
        
        # Actualizar la playlist
        execute_query(
            """
            UPDATE playlists 
            SET name = ?, description = ?
            WHERE id = ? AND user_id = ?
            """,
            (request.name, request.description, playlist_id, current_user.id)
        )
        
        # Obtener la playlist actualizada con el conteo de canciones
        updated_playlist = execute_query(
            """
            SELECT p.*, COUNT(ps.id) as song_count
            FROM playlists p
            LEFT JOIN playlist_songs ps ON p.id = ps.playlist_id
            WHERE p.id = ? AND p.user_id = ?
            GROUP BY p.id
            """,
            (playlist_id, current_user.id)
        )[0]
        
        logger.info(f"Playlist actualizada: {request.name}")
        
        return PlaylistResponse(
            id=updated_playlist['id'],
            name=updated_playlist['name'],
            description=updated_playlist['description'],
            created_at=datetime.fromisoformat(updated_playlist['created_at']),
            song_count=updated_playlist['song_count']
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error actualizando playlist: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al actualizar playlist: {str(e)}"
        )

@router.post("/playlists/{playlist_id}/songs", response_model=PlaylistSongResponse)
async def add_song_to_playlist(playlist_id: int, request: PlaylistSongAdd, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Agregar una canción a una playlist
    
    - **playlist_id**: ID de la playlist
    - **youtube_id**: ID del video de YouTube
    - **title**: Título de la canción
    - **channel**: Canal/artista
    - **duration**: Duración en segundos (opcional)
    - **thumbnail_url**: URL de la miniatura (opcional)
    """
    try:
        # Verificar que la playlist existe y pertenece al usuario
        playlist = execute_query(
            "SELECT id FROM playlists WHERE id = ? AND user_id = ?",
            (playlist_id, current_user.id)
        )
        
        if not playlist:
            raise HTTPException(
                status_code=404,
                detail="Playlist no encontrada"
            )
        
        # Verificar si la canción ya está en la playlist
        existing = execute_query(
            "SELECT id FROM playlist_songs WHERE playlist_id = ? AND youtube_id = ?",
            (playlist_id, request.youtube_id)
        )
        
        if existing:
            raise HTTPException(
                status_code=409,
                detail="Esta canción ya está en la playlist"
            )
        
        # Obtener la siguiente posición
        position_result = execute_query(
            "SELECT COALESCE(MAX(position), 0) + 1 as next_position FROM playlist_songs WHERE playlist_id = ?",
            (playlist_id,)
        )
        next_position = position_result[0]['next_position'] if position_result else 1
        
        # Agregar canción a la playlist
        song_id = execute_query(
            """
            INSERT INTO playlist_songs (playlist_id, youtube_id, title, channel, duration, thumbnail_url, position)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (playlist_id, request.youtube_id, request.title, request.channel,
             request.duration, request.thumbnail_url, next_position)
        )
        
        # Obtener la canción agregada
        song = execute_query(
            "SELECT * FROM playlist_songs WHERE id = ?",
            (song_id,)
        )[0]
        
        logger.info(f"Canción agregada a playlist {playlist_id}: {request.title}")
        
        return PlaylistSongResponse(
            id=song['id'],
            youtube_id=song['youtube_id'],
            title=song['title'],
            channel=song['channel'],
            duration=song['duration'],
            thumbnail_url=song['thumbnail_url'],
            position=song['position'],
            added_at=datetime.fromisoformat(song['added_at'])
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error agregando canción a playlist: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al agregar canción: {str(e)}"
        )

@router.get("/playlists/{playlist_id}/songs", response_model=List[PlaylistSongResponse])
async def get_playlist_songs(playlist_id: int, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Obtener todas las canciones de una playlist
    
    - **playlist_id**: ID de la playlist
    """
    try:
        # Verificar que la playlist existe y pertenece al usuario
        playlist = execute_query(
            "SELECT id FROM playlists WHERE id = ? AND user_id = ?",
            (playlist_id, current_user.id)
        )
        
        if not playlist:
            raise HTTPException(
                status_code=404,
                detail="Playlist no encontrada"
            )
        
        # Obtener canciones de la playlist
        songs = execute_query(
            """
            SELECT * FROM playlist_songs 
            WHERE playlist_id = ? 
            ORDER BY position ASC
            """,
            (playlist_id,)
        )
        
        if not songs:
            return []
        
        result = []
        for song in songs:
            result.append(PlaylistSongResponse(
                id=song['id'],
                youtube_id=song['youtube_id'],
                title=song['title'],
                channel=song['channel'],
                duration=song['duration'],
                thumbnail_url=song['thumbnail_url'],
                position=song['position'],
                added_at=datetime.fromisoformat(song['added_at'])
            ))
        
        logger.info(f"Obtenidas {len(result)} canciones de playlist {playlist_id}")
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error obteniendo canciones de playlist: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener canciones: {str(e)}"
        )

@router.delete("/playlists/{playlist_id}")
async def delete_playlist(playlist_id: int, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Eliminar una playlist
    
    - **playlist_id**: ID de la playlist
    """
    try:
        # Verificar que la playlist existe y pertenece al usuario
        playlist = execute_query(
            "SELECT id, name FROM playlists WHERE id = ? AND user_id = ?",
            (playlist_id, current_user.id)
        )
        
        if not playlist:
            raise HTTPException(
                status_code=404,
                detail="Playlist no encontrada"
            )
        
        # Eliminar canciones de la playlist
        execute_query(
            "DELETE FROM playlist_songs WHERE playlist_id = ?",
            (playlist_id,)
        )
        
        # Eliminar playlist
        execute_query(
            "DELETE FROM playlists WHERE id = ? AND user_id = ?",
            (playlist_id, current_user.id)
        )
        
        logger.info(f"Playlist eliminada: {playlist[0]['name']}")
        
        return {"message": "Playlist eliminada exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando playlist: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al eliminar playlist: {str(e)}"
        )

@router.delete("/playlists/{playlist_id}/songs/{song_id}")
async def remove_song_from_playlist(playlist_id: int, song_id: int, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Eliminar una canción de una playlist
    
    - **playlist_id**: ID de la playlist
    - **song_id**: ID de la canción en la playlist
    """
    try:
        # Verificar que la playlist pertenece al usuario
        playlist = execute_query(
            "SELECT id FROM playlists WHERE id = ? AND user_id = ?",
            (playlist_id, current_user.id)
        )
        
        if not playlist:
            raise HTTPException(
                status_code=404,
                detail="Playlist no encontrada"
            )
        
        # Verificar que la canción existe en la playlist
        song = execute_query(
            "SELECT id, title, position FROM playlist_songs WHERE id = ? AND playlist_id = ?",
            (song_id, playlist_id)
        )
        
        if not song:
            raise HTTPException(
                status_code=404,
                detail="Canción no encontrada en la playlist"
            )
        
        song_position = song[0]['position']
        
        # Eliminar canción
        execute_query(
            "DELETE FROM playlist_songs WHERE id = ? AND playlist_id = ?",
            (song_id, playlist_id)
        )
        
        # Reordenar posiciones de las canciones restantes
        execute_query(
            "UPDATE playlist_songs SET position = position - 1 WHERE playlist_id = ? AND position > ?",
            (playlist_id, song_position)
        )
        
        logger.info(f"Canción eliminada de playlist {playlist_id}: {song[0]['title']}")
        
        return {"message": "Canción eliminada de la playlist exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando canción de playlist: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al eliminar canción: {str(e)}"
        )
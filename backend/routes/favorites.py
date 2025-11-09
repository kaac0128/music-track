from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List
from models.schemas import FavoriteRequest, FavoriteResponse, UserResponse
from config.database import execute_query
from routes.auth import get_current_user_dependency
import logging
from datetime import datetime

router = APIRouter()
logger = logging.getLogger(__name__)

@router.post("/favorites", response_model=FavoriteResponse)
async def add_favorite(request: FavoriteRequest, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Agregar una canción a favoritos
    
    - **youtube_id**: ID del video de YouTube
    - **title**: Título de la canción
    - **channel**: Canal/artista
    - **duration**: Duración en segundos (opcional)
    - **thumbnail_url**: URL de la miniatura (opcional)
    """
    try:
        # Verificar si ya existe en favoritos
        existing = execute_query(
            "SELECT id FROM favorites WHERE user_id = ? AND youtube_id = ?",
            (current_user.id, request.youtube_id)
        )
        
        if existing:
            raise HTTPException(
                status_code=409,
                detail="Esta canción ya está en tus favoritos"
            )
        
        # Insertar nuevo favorito
        favorite_id = execute_query(
            """
            INSERT INTO favorites (user_id, youtube_id, title, channel, duration, thumbnail_url)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (current_user.id, request.youtube_id, request.title, request.channel, 
             request.duration, request.thumbnail_url)
        )
        
        # Obtener el favorito creado
        favorite = execute_query(
            "SELECT * FROM favorites WHERE id = ?",
            (favorite_id,)
        )[0]
        
        logger.info(f"Favorito agregado: {request.title}")
        
        return FavoriteResponse(
            id=favorite['id'],
            youtube_id=favorite['youtube_id'],
            title=favorite['title'],
            channel=favorite['channel'],
            duration=favorite['duration'],
            thumbnail_url=favorite['thumbnail_url'],
            added_at=datetime.fromisoformat(favorite['added_at'])
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error agregando favorito: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al agregar favorito: {str(e)}"
        )

@router.get("/favorites", response_model=List[FavoriteResponse])
async def get_favorites(
    current_user: UserResponse = Depends(get_current_user_dependency),
    limit: int = Query(50, ge=1, le=100, description="Número máximo de favoritos"),
    offset: int = Query(0, ge=0, description="Número de favoritos a saltar")
):
    """
    Obtener lista de canciones favoritas
    
    - **limit**: Número máximo de resultados (1-100)
    - **offset**: Número de resultados a saltar para paginación
    """
    try:
        favorites = execute_query(
            """
            SELECT * FROM favorites 
            WHERE user_id = ? 
            ORDER BY added_at DESC 
            LIMIT ? OFFSET ?
            """,
            (current_user.id, limit, offset)
        )
        
        if not favorites:
            return []
        
        result = []
        for fav in favorites:
            result.append(FavoriteResponse(
                id=fav['id'],
                youtube_id=fav['youtube_id'],
                title=fav['title'],
                channel=fav['channel'],
                duration=fav['duration'],
                thumbnail_url=fav['thumbnail_url'],
                added_at=datetime.fromisoformat(fav['added_at'])
            ))
        
        logger.info(f"Obtenidos {len(result)} favoritos")
        return result
        
    except Exception as e:
        logger.error(f"Error obteniendo favoritos: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener favoritos: {str(e)}"
        )

@router.delete("/favorites/{favorite_id}")
async def remove_favorite(favorite_id: int, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Eliminar una canción de favoritos
    
    - **favorite_id**: ID del favorito a eliminar
    """
    try:
        # Verificar que el favorito existe y pertenece al usuario
        existing = execute_query(
            "SELECT id, title FROM favorites WHERE id = ? AND user_id = ?",
            (favorite_id, current_user.id)
        )
        
        if not existing:
            raise HTTPException(
                status_code=404,
                detail="Favorito no encontrado"
            )
        
        # Eliminar favorito
        execute_query(
            "DELETE FROM favorites WHERE id = ? AND user_id = ?",
            (favorite_id, current_user.id)
        )
        
        logger.info(f"Favorito eliminado: {existing[0]['title']}")
        
        return {"message": "Favorito eliminado exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando favorito: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al eliminar favorito: {str(e)}"
        )

@router.delete("/favorites/by-youtube-id/{youtube_id}")
async def remove_favorite_by_youtube_id(youtube_id: str, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Eliminar una canción de favoritos usando el ID de YouTube
    
    - **youtube_id**: ID del video de YouTube
    """
    try:
        # Verificar que el favorito existe
        existing = execute_query(
            "SELECT id, title FROM favorites WHERE youtube_id = ? AND user_id = ?",
            (youtube_id, current_user.id)
        )
        
        if not existing:
            raise HTTPException(
                status_code=404,
                detail="Favorito no encontrado"
            )
        
        # Eliminar favorito
        execute_query(
            "DELETE FROM favorites WHERE youtube_id = ? AND user_id = ?",
            (youtube_id, current_user.id)
        )
        
        logger.info(f"Favorito eliminado por YouTube ID: {existing[0]['title']}")
        
        return {"message": "Favorito eliminado exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando favorito: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al eliminar favorito: {str(e)}"
        )

@router.get("/favorites/check/{youtube_id}")
async def check_favorite(youtube_id: str, current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Verificar si una canción está en favoritos
    
    - **youtube_id**: ID del video de YouTube
    """
    try:
        favorite = execute_query(
            "SELECT id FROM favorites WHERE youtube_id = ? AND user_id = ?",
            (youtube_id, current_user.id)
        )
        
        return {
            "is_favorite": len(favorite) > 0,
            "favorite_id": favorite[0]['id'] if favorite else None
        }
        
    except Exception as e:
        logger.error(f"Error verificando favorito: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al verificar favorito: {str(e)}"
        )

@router.get("/favorites/count")
async def get_favorites_count(current_user: UserResponse = Depends(get_current_user_dependency)):
    """
    Obtener el número total de favoritos del usuario
    """
    try:
        result = execute_query(
            "SELECT COUNT(*) as count FROM favorites WHERE user_id = ?",
            (current_user.id,)
        )
        
        return {"count": result[0]['count'] if result else 0}
        
    except Exception as e:
        logger.error(f"Error obteniendo conteo de favoritos: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener conteo: {str(e)}"
        )
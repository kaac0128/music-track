from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse, FileResponse
from models.schemas import StreamRequest, StreamResponse
from services.youtube_service import YouTubeService
from services.pytube_service import PyTubeService
from services.download_service import DownloadService
import logging
import re

router = APIRouter()
youtube_service = YouTubeService()
pytube_service = PyTubeService()
download_service = DownloadService()
logger = logging.getLogger(__name__)

@router.post("/stream", response_model=StreamResponse)
async def get_stream_url(request: StreamRequest):
    """
    Obtener la URL directa del stream de audio para un video de YouTube
    
    - **youtube_id**: ID del video de YouTube
    """
    try:
        if not request.youtube_id.strip():
            raise HTTPException(status_code=400, detail="El ID de YouTube no puede estar vacío")
        
        # Validar formato del ID de YouTube
        if not re.match(r'^[a-zA-Z0-9_-]{11}$', request.youtube_id):
            raise HTTPException(status_code=400, detail="Formato de ID de YouTube inválido")
        
        logger.info(f"Obteniendo stream para: {request.youtube_id}")
        
        stream_info = await youtube_service.get_stream_url(request.youtube_id)
        
        if not stream_info.get('stream_url'):
            raise HTTPException(
                status_code=404,
                detail="No se pudo obtener la URL del stream para este video"
            )
        
        response = StreamResponse(
            stream_url=stream_info['stream_url'],
            title=stream_info.get('title', ''),
            channel=stream_info.get('channel', ''),
            duration=stream_info.get('duration'),
            thumbnail_url=stream_info.get('thumbnail_url')
        )
        
        logger.info(f"Stream obtenido exitosamente: {response.title}")
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error obteniendo stream: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener el stream: {str(e)}"
        )

@router.get("/stream/{youtube_id}")
async def get_stream(youtube_id: str):
    """Obtener información del stream de un video de YouTube"""
    try:
        # URLs de prueba expandidas para verificar que el reproductor funciona
        test_audio_urls = {
            "dQw4w9WgXcQ": {
                "stream_url": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
                "title": "Rick Astley - Never Gonna Give You Up (Test Audio)",
                "channel": "Rick Astley",
                "duration": 213,
                "thumbnail_url": "https://i.ytimg.com/vi_webp/dQw4w9WgXcQ/maxresdefault.webp"
            },
            "jNQXAC9IVRw": {
                "stream_url": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
                "title": "Test Song 2",
                "channel": "Test Channel",
                "duration": 180,
                "thumbnail_url": "https://via.placeholder.com/480x360/FF0000/FFFFFF?text=Test+Video"
            },
            "qPD8Z51HDhU": {
                "stream_url": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
                "title": "Test Song 3 - Electronic",
                "channel": "Electronic Music",
                "duration": 195,
                "thumbnail_url": "https://via.placeholder.com/480x360/00FF00/FFFFFF?text=Electronic"
            },
            "7iWV5DdVUMg": {
                "stream_url": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
                "title": "Test Song 4 - Ambient",
                "channel": "Ambient Sounds",
                "duration": 220,
                "thumbnail_url": "https://via.placeholder.com/480x360/0000FF/FFFFFF?text=Ambient"
            }
        }
        
        if youtube_id in test_audio_urls:
            logger.info(f"Usando URL de prueba para {youtube_id}")
            return test_audio_urls[youtube_id]
        
        # Sistema de fallback: primero pytube, luego yt-dlp
        stream_info = None
        
        # Intentar primero con pytube
        try:
            logger.info(f"Intentando obtener stream con pytube para {youtube_id}")
            stream_info = await pytube_service.get_stream_url(youtube_id)
            logger.info(f"Éxito con pytube para {youtube_id}")
        except Exception as e:
            logger.warning(f"Pytube falló para {youtube_id}: {str(e)}")
            
            # Si pytube falla, intentar con yt-dlp
            try:
                logger.info(f"Intentando obtener stream con yt-dlp para {youtube_id}")
                stream_info = await youtube_service.get_stream_url(youtube_id)
                logger.info(f"Éxito con yt-dlp para {youtube_id}")
            except Exception as e2:
                logger.error(f"Ambos servicios fallaron para {youtube_id}. Pytube: {str(e)}, yt-dlp: {str(e2)}")
                raise Exception(f"No se pudo obtener una URL de stream válida. Pytube: {str(e)}, yt-dlp: {str(e2)}")
        
        return {
            "stream_url": stream_info["stream_url"],
            "title": stream_info["title"],
            "channel": stream_info["channel"],
            "duration": stream_info["duration"],
            "thumbnail_url": stream_info["thumbnail_url"]
        }
    except Exception as e:
        logger.error(f"Error obteniendo stream: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al obtener el stream: {str(e)}")

@router.get("/stream/redirect/{youtube_id}")
async def redirect_to_stream(youtube_id: str):
    """
    Redirigir directamente al stream de audio (útil para reproductores que soportan URLs directas)
    
    - **youtube_id**: ID del video de YouTube
    """
    try:
        stream_info = await youtube_service.get_stream_url(youtube_id)
        
        if not stream_info.get('stream_url'):
            raise HTTPException(
                status_code=404,
                detail="Stream no disponible"
            )
        
        return RedirectResponse(url=stream_info['stream_url'])
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en redirección: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="Error al obtener el stream"
        )

@router.post("/stream/batch")
async def get_multiple_streams(youtube_ids: list[str]):
    """
    Obtener URLs de stream para múltiples videos (útil para playlists)
    
    - **youtube_ids**: Lista de IDs de YouTube (máximo 10)
    """
    try:
        if len(youtube_ids) > 10:
            raise HTTPException(
                status_code=400,
                detail="Máximo 10 videos por solicitud"
            )
        
        if not youtube_ids:
            raise HTTPException(
                status_code=400,
                detail="La lista de IDs no puede estar vacía"
            )
        
        results = []
        for youtube_id in youtube_ids:
            try:
                # Validar cada ID
                if not re.match(r'^[a-zA-Z0-9_-]{11}$', youtube_id):
                    results.append({
                        "youtube_id": youtube_id,
                        "error": "Formato de ID inválido",
                        "stream_url": None
                    })
                    continue
                
                stream_info = await youtube_service.get_stream_url(youtube_id)
                results.append({
                    "youtube_id": youtube_id,
                    "stream_url": stream_info.get('stream_url'),
                    "title": stream_info.get('title'),
                    "channel": stream_info.get('channel'),
                    "duration": stream_info.get('duration'),
                    "thumbnail_url": stream_info.get('thumbnail_url'),
                    "error": None
                })
                
            except Exception as e:
                results.append({
                    "youtube_id": youtube_id,
                    "error": str(e),
                    "stream_url": None
                })
        
        return {"streams": results}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en batch streams: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error procesando streams: {str(e)}"
        )

@router.get("/stream/info/{youtube_id}")
async def get_video_info(youtube_id: str):
    """
    Obtener información del video sin la URL del stream
    
    - **youtube_id**: ID del video de YouTube
    """
    try:
        if not re.match(r'^[a-zA-Z0-9_-]{11}$', youtube_id):
            raise HTTPException(status_code=400, detail="Formato de ID de YouTube inválido")
        
        stream_info = await youtube_service.get_stream_url(youtube_id)
        
        return {
            "youtube_id": youtube_id,
            "title": stream_info.get('title'),
            "channel": stream_info.get('channel'),
            "duration": stream_info.get('duration'),
            "thumbnail_url": stream_info.get('thumbnail_url'),
            "view_count": stream_info.get('view_count')
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error obteniendo info: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener información: {str(e)}"
        )

@router.get("/download/{youtube_id}")
async def download_and_serve_audio(youtube_id: str):
    """Descargar temporalmente el audio y servirlo directamente desde el servidor"""
    try:
        if not re.match(r'^[a-zA-Z0-9_-]{11}$', youtube_id):
            raise HTTPException(status_code=400, detail="Formato de ID de YouTube inválido")
        
        logger.info(f"Iniciando descarga temporal para {youtube_id}")
        
        # Limpiar archivos antiguos antes de descargar
        download_service.cleanup_old_files(max_age_hours=2)
        
        # Descargar y obtener información del archivo
        file_info = await download_service.download_and_serve(youtube_id)
        
        # Servir el archivo directamente
        filename = f"{youtube_id}_{file_info.get('title', 'audio').replace(' ', '_')[:50]}.mp3"
        
        return download_service.get_file_response(
            file_path=file_info['file_path'],
            filename=filename
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en descarga y servicio: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al descargar y servir audio: {str(e)}"
        )

@router.get("/download-info/{youtube_id}")
async def get_download_info(youtube_id: str):
    """Obtener información sobre la descarga sin descargar el archivo"""
    try:
        if not re.match(r'^[a-zA-Z0-9_-]{11}$', youtube_id):
            raise HTTPException(status_code=400, detail="Formato de ID de YouTube inválido")
        
        logger.info(f"Obteniendo información de descarga para {youtube_id}")
        
        # Intentar descargar y obtener información
        file_info = await download_service.download_and_serve(youtube_id)
        
        return {
            "youtube_id": youtube_id,
            "title": file_info.get('title', ''),
            "channel": file_info.get('channel', ''),
            "duration": file_info.get('duration', 0),
            "thumbnail_url": file_info.get('thumbnail_url', ''),
            "download_url": f"/api/stream/download/{youtube_id}",
            "method": file_info.get('download_method', 'unknown'),
            "status": "ready"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error obteniendo info de descarga: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener información de descarga: {str(e)}"
        )
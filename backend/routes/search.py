from fastapi import APIRouter, HTTPException, Query
from typing import List
from models.schemas import SearchRequest, SearchResult, SearchResponse, ErrorResponse
from services.youtube_service import YouTubeService
import logging

router = APIRouter()
youtube_service = YouTubeService()
logger = logging.getLogger(__name__)

@router.post("/search", response_model=SearchResponse)
async def search_music(request: SearchRequest):
    """
    Buscar música en YouTube
    
    - **query**: Término de búsqueda (nombre de canción, artista, etc.)
    - **max_results**: Número máximo de resultados (default: 5, max: 50)
    """
    try:
        if not request.query.strip():
            raise HTTPException(status_code=400, detail="La consulta de búsqueda no puede estar vacía")
        
        # Limitar resultados máximos
        max_results = min(request.max_results, 50)
        
        logger.info(f"Buscando: {request.query} (max: {max_results})")
        
        results = await youtube_service.search_videos(
            query=request.query,
            max_results=max_results
        )
        
        if not results:
            return {
                "results": [],
                "total_results": 0
            }
        
        # Convertir a formato de respuesta
        search_results = []
        for result in results:
            search_results.append(SearchResult(
                youtube_id=result['youtube_id'],
                title=result['title'],
                channel=result['channel'],
                duration=result['duration'],
                thumbnail_url=result['thumbnail_url'],
                view_count=result.get('view_count'),
                published_at=result.get('published_at')
            ))
        
        logger.info(f"Encontrados {len(search_results)} resultados")
        return {
            "results": search_results,
            "total_results": len(search_results)
        }
        
    except Exception as e:
        logger.error(f"Error en búsqueda: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al buscar música: {str(e)}"
        )

@router.get("/search", response_model=SearchResponse)
async def search_music_get(
    q: str = Query(..., description="Término de búsqueda"),
    max_results: int = Query(5, ge=1, le=50, description="Número máximo de resultados")
):
    """
    Buscar música en YouTube usando parámetros GET
    
    - **q**: Término de búsqueda
    - **max_results**: Número máximo de resultados (1-50)
    """
    request = SearchRequest(query=q, max_results=max_results)
    return await search_music(request)

@router.get("/search/suggestions")
async def get_search_suggestions(q: str = Query(..., description="Término parcial para sugerencias")):
    """
    Obtener sugerencias de búsqueda (implementación básica)
    """
    try:
        if len(q.strip()) < 2:
            return {"suggestions": []}
        
        # Por ahora, retornamos sugerencias básicas
        # En el futuro se puede integrar con la API de sugerencias de YouTube
        basic_suggestions = [
            f"{q} música",
            f"{q} canción",
            f"{q} oficial",
            f"{q} audio",
            f"{q} letra"
        ]
        
        return {"suggestions": basic_suggestions[:5]}
        
    except Exception as e:
        logger.error(f"Error obteniendo sugerencias: {str(e)}")
        return {"suggestions": []}

@router.get("/trending")
async def get_trending_music():
    """
    Obtener música trending (resultados predefinidos para carga rápida)
    """
    try:
        # Resultados trending predefinidos para carga instantánea
        trending_results = [
            SearchResult(
                youtube_id="dQw4w9WgXcQ",
                title="Rick Astley - Never Gonna Give You Up (Official Video)",
                channel="Rick Astley",
                duration="3:33",
                thumbnail_url="https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
                view_count="1.4B visualizaciones",
                published_at="2009-10-25"
            ),
            SearchResult(
                youtube_id="9bZkp7q19f0",
                title="PSY - GANGNAM STYLE(강남스타일) M/V",
                channel="officialpsy",
                duration="4:13",
                thumbnail_url="https://i.ytimg.com/vi/9bZkp7q19f0/mqdefault.jpg",
                view_count="4.8B visualizaciones",
                published_at="2012-07-15"
            ),
            SearchResult(
                youtube_id="kJQP7kiw5Fk",
                title="Luis Fonsi - Despacito ft. Daddy Yankee",
                channel="LuisFonsiVEVO",
                duration="4:42",
                thumbnail_url="https://i.ytimg.com/vi/kJQP7kiw5Fk/mqdefault.jpg",
                view_count="8.2B visualizaciones",
                published_at="2017-01-12"
            ),
            SearchResult(
                youtube_id="fJ9rUzIMcZQ",
                title="Queen - Bohemian Rhapsody (Official Video Remastered)",
                channel="Queen Official",
                duration="5:55",
                thumbnail_url="https://i.ytimg.com/vi/fJ9rUzIMcZQ/mqdefault.jpg",
                view_count="1.9B visualizaciones",
                published_at="2008-08-01"
            ),
            SearchResult(
                youtube_id="JGwWNGJdvx8",
                title="Ed Sheeran - Shape of You (Official Video)",
                channel="Ed Sheeran",
                duration="3:54",
                thumbnail_url="https://i.ytimg.com/vi/JGwWNGJdvx8/mqdefault.jpg",
                view_count="6.1B visualizaciones",
                published_at="2017-01-30"
            ),
            SearchResult(
                youtube_id="YQHsXMglC9A",
                title="Adele - Hello (Official Music Video)",
                channel="Adele",
                duration="6:07",
                thumbnail_url="https://i.ytimg.com/vi/YQHsXMglC9A/mqdefault.jpg",
                view_count="3.2B visualizaciones",
                published_at="2015-10-22"
            ),
            SearchResult(
                youtube_id="hT_nvWreIhg",
                title="The Weeknd - Blinding Lights (Official Video)",
                channel="The Weeknd",
                duration="4:21",
                thumbnail_url="https://i.ytimg.com/vi/hT_nvWreIhg/mqdefault.jpg",
                view_count="1.1B visualizaciones",
                published_at="2020-01-21"
            ),
            SearchResult(
                youtube_id="60ItHLz5WEA",
                title="Alan Walker - Faded",
                channel="Alan Walker",
                duration="3:33",
                thumbnail_url="https://i.ytimg.com/vi/60ItHLz5WEA/mqdefault.jpg",
                view_count="3.4B visualizaciones",
                published_at="2015-12-03"
            )
        ]
        
        logger.info(f"Devolviendo {len(trending_results)} resultados trending predefinidos")
        return {"results": trending_results}
        
    except Exception as e:
        logger.error(f"Error obteniendo trending: {str(e)}")
        return {
            "results": [],
            "total_results": 0
        }
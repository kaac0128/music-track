from pytube import YouTube, Search
import asyncio
from typing import Dict, List, Optional
import re
from datetime import datetime

class PyTubeService:
    def __init__(self):
        pass
    
    def extract_video_id(self, url: str) -> Optional[str]:
        """Extraer el ID del video de una URL de YouTube"""
        patterns = [
            r'(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([^&\n?#]+)',
            r'youtube\.com/watch\?.*v=([^&\n?#]+)'
        ]
        
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return None
    
    async def get_stream_url(self, youtube_id: str) -> Dict:
        """Obtener la URL directa del stream de audio usando pytube"""
        try:
            url = f"https://www.youtube.com/watch?v={youtube_id}"
            print(f"DEBUG: Intentando obtener stream con pytube para {youtube_id}")
            
            # Ejecutar pytube en un hilo separado para no bloquear
            loop = asyncio.get_event_loop()
            yt = await loop.run_in_executor(None, YouTube, url)
            
            # Obtener streams de audio únicamente
            audio_streams = yt.streams.filter(only_audio=True, file_extension='mp4')
            
            if not audio_streams:
                # Si no hay streams de audio, intentar con streams progresivos
                print("DEBUG: No se encontraron streams de audio, intentando con streams progresivos")
                audio_streams = yt.streams.filter(progressive=True, file_extension='mp4')
            
            if not audio_streams:
                raise Exception("No se encontraron streams de audio disponibles")
            
            # Obtener el stream de mejor calidad
            best_stream = audio_streams.order_by('abr').desc().first()
            
            if not best_stream:
                raise Exception("No se pudo obtener el mejor stream de audio")
            
            print(f"DEBUG: Stream encontrado - Calidad: {best_stream.abr}, Formato: {best_stream.mime_type}")
            
            return {
                'stream_url': best_stream.url,
                'title': yt.title or '',
                'channel': yt.author or '',
                'duration': yt.length or 0,
                'thumbnail_url': yt.thumbnail_url or '',
                'view_count': yt.views or 0
            }
            
        except Exception as e:
            print(f"DEBUG: Error en pytube get_stream_url: {str(e)}")
            raise Exception(f"Error al obtener stream con pytube: {str(e)}")
    
    async def search_videos(self, query: str, max_results: int = 5) -> List[Dict]:
        """Buscar videos en YouTube usando pytube"""
        try:
            print(f"DEBUG: Buscando videos con pytube: {query}")
            
            # Ejecutar búsqueda en un hilo separado
            loop = asyncio.get_event_loop()
            search = await loop.run_in_executor(None, Search, query)
            
            results = []
            count = 0
            
            for video in search.results:
                if count >= max_results:
                    break
                
                try:
                    # Formatear el conteo de vistas
                    view_count_str = self._format_view_count(video.views) if video.views else 'N/A'
                    
                    # Formatear fecha de publicación
                    published_at = ''
                    if hasattr(video, 'publish_date') and video.publish_date:
                        published_at = video.publish_date.isoformat() + 'Z'
                    
                    results.append({
                        'youtube_id': video.video_id,
                        'title': video.title or '',
                        'channel': video.author or '',
                        'duration': self._format_duration(video.length or 0),
                        'thumbnail_url': video.thumbnail_url or '',
                        'view_count': view_count_str,
                        'published_at': published_at
                    })
                    
                    count += 1
                    
                except Exception as e:
                    print(f"DEBUG: Error procesando video {video.video_id}: {str(e)}")
                    continue
            
            return results
            
        except Exception as e:
            print(f"DEBUG: Error en búsqueda con pytube: {str(e)}")
            raise Exception(f"Error en búsqueda con pytube: {str(e)}")
    
    def _format_duration(self, seconds: int) -> str:
        """Formatear duración en formato MM:SS o HH:MM:SS"""
        if seconds == 0:
            return "0:00"
        
        hours = seconds // 3600
        minutes = (seconds % 3600) // 60
        secs = seconds % 60
        
        if hours > 0:
            return f"{hours}:{minutes:02d}:{secs:02d}"
        else:
            return f"{minutes}:{secs:02d}"
    
    def _format_view_count(self, count: int) -> str:
        """Formatear número de visualizaciones"""
        if count >= 1_000_000:
            return f"{count / 1_000_000:.1f}M"
        elif count >= 1_000:
            return f"{count / 1_000:.1f}K"
        else:
            return str(count)
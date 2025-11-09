import yt_dlp
import asyncio
from typing import Dict, List, Optional
import re

class YouTubeService:
    def __init__(self):
        self.ydl_opts = {
            'format': 'bestaudio/best',
            'noplaylist': True,
            'quiet': True,
            'no_warnings': True,
            'extractaudio': True,
            'audioformat': 'mp3',
            'outtmpl': '%(extractor)s-%(id)s-%(title)s.%(ext)s',
        }
    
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
        """Obtener la URL directa del stream de audio usando yt-dlp con múltiples estrategias"""
        try:
            url = f"https://www.youtube.com/watch?v={youtube_id}"
            
            # Estrategia 1: Configuración básica con cookies
            ydl_opts_basic = {
                'format': 'bestaudio/best',
                'noplaylist': True,
                'quiet': True,
                'no_warnings': True,
                'extractaudio': False,
                'outtmpl': '%(extractor)s-%(id)s-%(title)s.%(ext)s',
            }
            
            # Estrategia 2: Configuración con cliente móvil
            ydl_opts_mobile = {
                'format': 'bestaudio/best',
                'noplaylist': True,
                'quiet': True,
                'no_warnings': True,
                'extractaudio': False,
                'outtmpl': '%(extractor)s-%(id)s-%(title)s.%(ext)s',
                'extractor_args': {
                    'youtube': {
                        'player_client': ['android_music', 'android', 'ios']
                    }
                }
            }
            
            # Estrategia 3: Configuración con bypass de edad
            ydl_opts_bypass = {
                'format': 'bestaudio/best',
                'noplaylist': True,
                'quiet': True,
                'no_warnings': True,
                'extractaudio': False,
                'outtmpl': '%(extractor)s-%(id)s-%(title)s.%(ext)s',
                'extractor_args': {
                    'youtube': {
                        'player_client': ['android_embedded'],
                        'skip': ['hls']
                    }
                }
            }
            
            strategies = [ydl_opts_basic, ydl_opts_mobile, ydl_opts_bypass]
            
            for i, opts in enumerate(strategies):
                try:
                    print(f"DEBUG: Intentando estrategia {i+1} para {youtube_id}")
                    
                    with yt_dlp.YoutubeDL(opts) as ydl:
                        loop = asyncio.get_event_loop()
                        info = await loop.run_in_executor(
                            None, 
                            lambda: ydl.extract_info(url, download=False)
                        )
                        
                        formats = info.get('formats', [])
                        audio_url = None
                        
                        # Buscar formatos de audio válidos
                        valid_formats = []
                        for fmt in formats:
                            if (fmt.get('acodec') != 'none' and 
                                fmt.get('url') and 
                                not fmt.get('url', '').startswith('https://i.ytimg.com/sb/')):
                                valid_formats.append(fmt)
                        
                        if valid_formats:
                            # Priorizar audio puro
                            audio_only = [f for f in valid_formats if f.get('vcodec') == 'none']
                            if audio_only:
                                audio_only.sort(key=lambda x: x.get('abr', 0) or 0, reverse=True)
                                audio_url = audio_only[0].get('url')
                                print(f"DEBUG: Estrategia {i+1} exitosa - Audio puro: {audio_only[0].get('format_id')}")
                            else:
                                # Usar el mejor formato disponible
                                valid_formats.sort(key=lambda x: (x.get('abr', 0) or 0, x.get('height', 0) or 0), reverse=True)
                                audio_url = valid_formats[0].get('url')
                                print(f"DEBUG: Estrategia {i+1} exitosa - Formato mixto: {valid_formats[0].get('format_id')}")
                            
                            if audio_url:
                                return {
                                    'stream_url': audio_url,
                                    'title': info.get('title', ''),
                                    'channel': info.get('uploader', ''),
                                    'duration': info.get('duration', 0),
                                    'thumbnail_url': info.get('thumbnail', ''),
                                    'view_count': info.get('view_count', 0)
                                }
                        
                        print(f"DEBUG: Estrategia {i+1} falló - No se encontraron formatos válidos")
                        
                except Exception as e:
                    print(f"DEBUG: Estrategia {i+1} falló con error: {str(e)}")
                    continue
            
            # Si todas las estrategias fallan, devolver un error específico
            raise Exception("No se pudo obtener una URL de stream válida. YouTube puede estar bloqueando las peticiones.")
                
        except Exception as e:
            print(f"DEBUG: Error general en get_stream_url: {str(e)}")
            raise Exception(f"Error al obtener stream: {str(e)}")
    
    async def search_videos(self, query: str, max_results: int = 5) -> List[Dict]:
        """Buscar videos en YouTube usando yt-dlp"""
        return await self._search_with_ydl(query, max_results)
    
    async def _search_with_ydl(self, query: str, max_results: int) -> List[Dict]:
        """Búsqueda usando yt-dlp"""
        try:
            search_opts = {
                'quiet': True,
                'no_warnings': True,
                'extract_flat': False,  # Necesario para obtener resultados de búsqueda
                'default_search': 'ytsearch' + str(max_results) + ':'
            }
            
            with yt_dlp.YoutubeDL(search_opts) as ydl:
                loop = asyncio.get_event_loop()
                search_results = await loop.run_in_executor(
                    None,
                    lambda: ydl.extract_info(query, download=False)
                )
                
                entries = search_results.get('entries', []) if search_results else []
                
                results = []
                for entry in entries:
                    if entry:  # Verificar que la entrada no sea None
                        # Extracción con datos completos
                        view_count = entry.get('view_count')
                        formatted_views = self._format_view_count(view_count) if view_count else 'N/A'
                        
                        upload_date = entry.get('upload_date', '')
                        formatted_date = f"{upload_date[:4]}-{upload_date[4:6]}-{upload_date[6:8]}" if len(upload_date) == 8 else ''
                        
                        results.append({
                            'youtube_id': entry.get('id', ''),
                            'title': entry.get('title', ''),
                            'channel': entry.get('uploader', '') or entry.get('channel', ''),
                            'duration': entry.get('duration_string', '') or self._format_duration(entry.get('duration', 0)),
                            'thumbnail_url': entry.get('thumbnail') or f"https://img.youtube.com/vi/{entry.get('id', '')}/mqdefault.jpg",
                            'view_count': formatted_views,
                            'published_at': formatted_date
                        })
                
                return results
                
        except Exception as e:
            raise Exception(f"Error en búsqueda con yt-dlp: {str(e)}")
    
    def _parse_duration(self, duration_str: str) -> int:
        """Convertir duración ISO 8601 a segundos"""
        import re
        match = re.match(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', duration_str)
        if not match:
            return 0
        
        hours = int(match.group(1) or 0)
        minutes = int(match.group(2) or 0)
        seconds = int(match.group(3) or 0)
        
        return hours * 3600 + minutes * 60 + seconds
    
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
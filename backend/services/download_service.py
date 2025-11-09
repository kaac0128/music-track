import os
import asyncio
import tempfile
from typing import Dict, Optional
import logging
from pathlib import Path
import yt_dlp
from fastapi import HTTPException
from fastapi.responses import FileResponse
import time

logger = logging.getLogger(__name__)

class DownloadService:
    def __init__(self):
        # Crear directorio temporal para descargas
        self.temp_dir = Path(tempfile.gettempdir()) / "music_track_downloads"
        self.temp_dir.mkdir(exist_ok=True)
        
        # Configuración de yt-dlp para descarga (sin conversión FFmpeg)
        self.ydl_opts = {
            'format': 'bestaudio/best',
            'outtmpl': str(self.temp_dir / '%(id)s.%(ext)s'),
            'noplaylist': True,
            'quiet': True,
            'no_warnings': True,
            # Configuraciones adicionales para evitar bloqueos
            'extractor_args': {
                'youtube': {
                    'player_client': ['android_music', 'android', 'web'],
                    'skip': ['hls', 'dash']
                }
            },
            'http_headers': {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        }
    
    async def download_and_serve(self, youtube_id: str) -> Dict:
        """Descargar audio temporalmente y devolver información para servir el archivo"""
        try:
            logger.info(f"Iniciando descarga temporal para {youtube_id}")
            
            # Verificar si el archivo ya existe (buscar cualquier extensión de audio)
            existing_files = list(self.temp_dir.glob(f"{youtube_id}.*"))
            audio_extensions = ['.m4a', '.webm', '.mp3', '.mp4']
            
            for file_path in existing_files:
                if file_path.suffix.lower() in audio_extensions:
                    logger.info(f"Archivo ya existe para {youtube_id}: {file_path.name}")
                    return await self._get_file_info(youtube_id, file_path)
            
            url = f"https://www.youtube.com/watch?v={youtube_id}"
            
            # Descargar en un hilo separado
            loop = asyncio.get_event_loop()
            info = await loop.run_in_executor(
                None, 
                self._download_audio, 
                url, 
                youtube_id
            )
            
            if not info:
                raise Exception("No se pudo descargar el audio")
            
            # Buscar el archivo descargado (puede tener diferentes extensiones)
            downloaded_files = list(self.temp_dir.glob(f"{youtube_id}.*"))
            audio_file = None
            
            for file_path in downloaded_files:
                if file_path.suffix.lower() in ['.m4a', '.webm', '.mp3', '.mp4']:
                    audio_file = file_path
                    break
            
            if not audio_file or not audio_file.exists():
                raise Exception("El archivo no se descargó correctamente")
            
            logger.info(f"Descarga completada para {youtube_id}")
            
            return {
                'file_path': str(audio_file),
                'title': info.get('title', ''),
                'channel': info.get('uploader', ''),
                'duration': info.get('duration', 0),
                'thumbnail_url': info.get('thumbnail', ''),
                'view_count': info.get('view_count', 0),
                'download_method': 'server_download',
                'file_extension': audio_file.suffix
            }
            
        except Exception as e:
            logger.error(f"Error en descarga para {youtube_id}: {str(e)}")
            raise Exception(f"Error al descargar audio: {str(e)}")
    
    def _download_audio(self, url: str, youtube_id: str) -> Optional[Dict]:
        """Función sincrónica para descargar audio"""
        try:
            with yt_dlp.YoutubeDL(self.ydl_opts) as ydl:
                # Extraer información sin descargar primero
                info = ydl.extract_info(url, download=False)
                
                # Ahora descargar
                ydl.download([url])
                
                return info
                
        except Exception as e:
            logger.error(f"Error en _download_audio: {str(e)}")
            return None
    
    async def _get_file_info(self, youtube_id: str, file_path: Path) -> Dict:
        """Obtener información de un archivo ya descargado"""
        try:
            url = f"https://www.youtube.com/watch?v={youtube_id}"
            
            # Extraer solo la información, sin descargar
            ydl_opts_info = {
                'quiet': True,
                'no_warnings': True,
            }
            
            loop = asyncio.get_event_loop()
            info = await loop.run_in_executor(
                None,
                lambda: self._extract_info_only(url, ydl_opts_info)
            )
            
            return {
                'file_path': str(file_path),
                'title': info.get('title', '') if info else f'Audio {youtube_id}',
                'channel': info.get('uploader', '') if info else 'Unknown',
                'duration': info.get('duration', 0) if info else 0,
                'thumbnail_url': info.get('thumbnail', '') if info else '',
                'view_count': info.get('view_count', 0) if info else 0,
                'download_method': 'cached'
            }
            
        except Exception as e:
            logger.warning(f"No se pudo obtener info para {youtube_id}: {str(e)}")
            return {
                'file_path': str(file_path),
                'title': f'Audio {youtube_id}',
                'channel': 'Unknown',
                'duration': 0,
                'thumbnail_url': '',
                'view_count': 0,
                'download_method': 'cached_no_info'
            }
    
    def _extract_info_only(self, url: str, opts: Dict) -> Optional[Dict]:
        """Extraer solo información sin descargar"""
        try:
            with yt_dlp.YoutubeDL(opts) as ydl:
                return ydl.extract_info(url, download=False)
        except Exception:
            return None
    
    def cleanup_old_files(self, max_age_hours: int = 24):
        """Limpiar archivos antiguos del directorio temporal"""
        try:
            current_time = time.time()
            max_age_seconds = max_age_hours * 3600
            
            # Limpiar archivos de audio de cualquier extensión
            audio_patterns = ["*.m4a", "*.webm", "*.mp3", "*.mp4"]
            for pattern in audio_patterns:
                for file_path in self.temp_dir.glob(pattern):
                    if current_time - file_path.stat().st_mtime > max_age_seconds:
                        file_path.unlink()
                        logger.info(f"Archivo temporal eliminado: {file_path.name}")
                    
        except Exception as e:
            logger.error(f"Error limpiando archivos temporales: {str(e)}")
    
    def get_file_response(self, file_path: str, filename: str) -> FileResponse:
        """Crear respuesta de archivo para servir el audio"""
        # Determinar el tipo MIME basado en la extensión
        file_ext = Path(file_path).suffix.lower()
        media_type_map = {
            '.mp3': 'audio/mpeg',
            '.m4a': 'audio/mp4',
            '.webm': 'audio/webm',
            '.mp4': 'audio/mp4'
        }
        media_type = media_type_map.get(file_ext, 'audio/mpeg')
        
        return FileResponse(
            path=file_path,
            media_type=media_type,
            filename=filename,
            headers={
                "Cache-Control": "public, max-age=3600",
                "Accept-Ranges": "bytes"
            }
        )
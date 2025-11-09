import os
from typing import Optional

# Configuración de YouTube (usando yt-dlp sin API key)
# YOUTUBE_API_KEY ya no es necesario - se usa yt-dlp directamente

# Configuración de la base de datos
DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///music_track.db")

# Configuración del servidor
HOST: str = os.getenv("HOST", "0.0.0.0")
PORT: int = int(os.getenv("PORT", "8000"))
DEBUG: bool = os.getenv("DEBUG", "True").lower() == "true"

# Configuración de CORS
ALLOWED_ORIGINS: list = [
    "http://localhost:3000",  # React development server
    "http://localhost:5173",  # Vite development server
    "http://localhost:19006", # Expo development server
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",  # Vite development server
    "http://127.0.0.1:19006",
]

# Configuración de JWT (para autenticación futura)
SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key-here-change-in-production")
ALGORITHM: str = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

# Configuración de yt-dlp
YT_DLP_OPTIONS = {
    'format': 'bestaudio/best',
    'noplaylist': True,
    'quiet': True,
    'no_warnings': True,
    'extractaudio': True,
    'audioformat': 'mp3',
    'outtmpl': '%(extractor)s-%(id)s-%(title)s.%(ext)s',
    'socket_timeout': 30,
    'retries': 3,
}

# Configuración de cache
CACHE_EXPIRE_MINUTES: int = 60
MAX_CACHE_SIZE: int = 1000

# Límites de la API
MAX_SEARCH_RESULTS: int = 50
DEFAULT_SEARCH_RESULTS: int = 10
MAX_PLAYLIST_SIZE: int = 1000

# Configuración de logging
LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
LOG_FORMAT: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
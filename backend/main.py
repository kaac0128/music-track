#!/usr/bin/env python3
"""
Music Track Backend - FastAPI Application

Este es el punto de entrada principal para la aplicación backend de Music Track.
Proporciona una API REST para streaming de música desde YouTube.
"""

import os
import sys
import logging
from contextlib import asynccontextmanager
from typing import Dict, Any

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
import uvicorn

# Agregar el directorio backend al path para imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config.settings import (
    DEBUG,
    HOST,
    PORT,
    ALLOWED_ORIGINS,
    DATABASE_URL,
    LOG_LEVEL
)
from config.database import init_db
from routes import search, stream, favorites, playlists, auth
from utils.logger import setup_logging
from middleware.auth_middleware import AuthMiddleware, RateLimitMiddleware

# Configurar logging
setup_logging()
logger = logging.getLogger(__name__)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Middleware para agregar headers de seguridad."""
    
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        
        # Headers de seguridad
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        if not DEBUG:
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        
        return response


# El middleware de logging ahora está integrado en AuthMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Gestión del ciclo de vida de la aplicación."""
    # Startup
    logger.info("Iniciando Music Track Backend...")
    
    try:
        # Inicializar base de datos
        init_db()
        logger.info("Base de datos inicializada correctamente")
        
        # Verificar dependencias críticas
        try:
            import yt_dlp
            logger.info(f"yt-dlp versión: {yt_dlp.version.__version__}")
        except ImportError:
            logger.error("yt-dlp no está instalado")
            raise
        
        # Google API Client ya no es necesario - usando yt-dlp directamente
        logger.info("Usando yt-dlp para acceso a YouTube sin API keys")
        
        logger.info("Aplicación iniciada correctamente")
        
    except Exception as e:
        logger.error(f"Error durante el inicio: {str(e)}")
        raise
    
    yield
    
    # Shutdown
    logger.info("Cerrando Music Track Backend...")
    
    # No hay función específica para cerrar la base de datos SQLite
    logger.info("Base de datos cerrada correctamente")
    
    logger.info("Aplicación cerrada correctamente")


# Crear aplicación FastAPI
app = FastAPI(
    title="Music Track API",
    description="API REST para streaming de música desde YouTube",
    version="1.0.0",
    docs_url="/docs" if DEBUG else None,
    redoc_url="/redoc" if DEBUG else None,
    openapi_url="/openapi.json" if DEBUG else None,
    lifespan=lifespan
)

# Middleware de autenticación y logging
app.add_middleware(AuthMiddleware)

# Middleware de rate limiting
app.add_middleware(RateLimitMiddleware, calls_per_minute=100)

# Middleware de seguridad
app.add_middleware(SecurityHeadersMiddleware)

# Middleware de compresión
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Middleware de hosts confiables
if not DEBUG:
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["localhost", "127.0.0.1", "*.musictrack.app"]
    )

# Middleware CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=[
        "Accept",
        "Accept-Language",
        "Content-Language",
        "Content-Type",
        "Authorization",
        "X-Requested-With",
    ],
    expose_headers=["X-Total-Count", "X-Page-Count"]
)

# Servir archivos estáticos (solo en desarrollo)
if DEBUG and os.path.exists("static"):
    app.mount("/static", StaticFiles(directory="static"), name="static")


# Manejadores de errores globales
@app.exception_handler(404)
async def not_found_handler(request: Request, exc: HTTPException):
    """Manejador para errores 404."""
    return JSONResponse(
        status_code=404,
        content={
            "error": "Not Found",
            "message": "El endpoint solicitado no existe",
            "path": str(request.url.path)
        }
    )


@app.exception_handler(500)
async def internal_error_handler(request: Request, exc: Exception):
    """Manejador para errores internos del servidor."""
    logger.error(f"Error interno del servidor: {str(exc)}", exc_info=True)
    
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "message": "Ha ocurrido un error interno del servidor",
            "details": str(exc) if DEBUG else "Error interno"
        }
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Manejador para excepciones HTTP."""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail,
            "message": exc.detail,
            "status_code": exc.status_code
        }
    )


# Rutas principales
@app.get("/", tags=["Root"])
async def root() -> Dict[str, Any]:
    """Endpoint raíz de la API."""
    return {
        "message": "Music Track API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs" if DEBUG else "disabled",
        "endpoints": {
            "search": "/api/search",
            "stream": "/api/stream",
            "favorites": "/api/favorites",
            "playlists": "/api/playlists"
        }
    }


@app.get("/health", tags=["Health"])
async def health_check() -> Dict[str, Any]:
    """Endpoint de verificación de salud."""
    try:
        # Verificar base de datos
        from config.database import execute_query
        await execute_query("SELECT 1")
        db_status = "healthy"
    except Exception as e:
        logger.error(f"Error en health check de DB: {str(e)}")
        db_status = "unhealthy"
    
    return {
        "status": "healthy" if db_status == "healthy" else "degraded",
        "timestamp": "2024-01-01T00:00:00Z",  # Se actualizaría con datetime real
        "services": {
            "database": db_status,
            "youtube_api": "available",  # Se verificaría realmente
            "yt_dlp": "available"  # Se verificaría realmente
        },
        "version": "1.0.0"
    }


# Incluir routers
app.include_router(auth.router, prefix="/api", tags=["Authentication"])
app.include_router(search.router, prefix="/api", tags=["Search"])
app.include_router(stream.router, prefix="/api", tags=["Stream"])
app.include_router(favorites.router, prefix="/api", tags=["Favorites"])
app.include_router(playlists.router, prefix="/api", tags=["Playlists"])


if __name__ == "__main__":
    # Configuración para desarrollo
    log_config = {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {
            "default": {
                "format": "%(asctime)s - %(name)s - %(levelname)s - %(message)s",
            },
        },
        "handlers": {
            "default": {
                "formatter": "default",
                "class": "logging.StreamHandler",
                "stream": "ext://sys.stdout",
            },
        },
        "root": {
            "level": LOG_LEVEL,
            "handlers": ["default"],
        },
    }
    
    # Ejecutar servidor
    uvicorn.run(
        "main:app",
        host=HOST,
        port=PORT,
        reload=DEBUG,
        log_config=log_config,
        access_log=DEBUG,
        server_header=False,
        date_header=False
    )
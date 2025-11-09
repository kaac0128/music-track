#!/usr/bin/env python3
"""
Utilidades de logging para Music Track Backend

Este módulo configura el sistema de logging de la aplicación.
"""

import logging
import logging.handlers
import os
import sys
from datetime import datetime
from pathlib import Path
from typing import Optional

from config.settings import LOG_LEVEL, DEBUG


def setup_logging(log_level: Optional[str] = None) -> None:
    """
    Configura el sistema de logging de la aplicación.
    
    Args:
        log_level: Nivel de logging (DEBUG, INFO, WARNING, ERROR, CRITICAL)
    """
    if log_level is None:
        log_level = LOG_LEVEL
    
    # Crear directorio de logs si no existe
    log_dir = Path("logs")
    log_dir.mkdir(exist_ok=True)
    
    # Configurar formato de logging
    log_format = (
        "%(asctime)s - %(name)s - %(levelname)s - "
        "%(filename)s:%(lineno)d - %(message)s"
    )
    
    date_format = "%Y-%m-%d %H:%M:%S"
    
    # Configurar logging básico
    logging.basicConfig(
        level=getattr(logging, log_level.upper()),
        format=log_format,
        datefmt=date_format,
        handlers=[]
    )
    
    # Obtener logger raíz
    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    
    # Handler para consola
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(getattr(logging, log_level.upper()))
    
    # Formato más simple para consola en desarrollo
    if DEBUG:
        console_format = "%(levelname)s - %(name)s - %(message)s"
    else:
        console_format = log_format
    
    console_formatter = logging.Formatter(console_format, date_format)
    console_handler.setFormatter(console_formatter)
    root_logger.addHandler(console_handler)
    
    # Handler para archivo (solo en producción o si se especifica)
    if not DEBUG or os.getenv("ENABLE_FILE_LOGGING", "false").lower() == "true":
        # Archivo de log general
        file_handler = logging.handlers.RotatingFileHandler(
            log_dir / "music_track.log",
            maxBytes=10 * 1024 * 1024,  # 10MB
            backupCount=5,
            encoding="utf-8"
        )
        file_handler.setLevel(logging.INFO)
        file_formatter = logging.Formatter(log_format, date_format)
        file_handler.setFormatter(file_formatter)
        root_logger.addHandler(file_handler)
        
        # Archivo de log para errores
        error_handler = logging.handlers.RotatingFileHandler(
            log_dir / "errors.log",
            maxBytes=5 * 1024 * 1024,  # 5MB
            backupCount=3,
            encoding="utf-8"
        )
        error_handler.setLevel(logging.ERROR)
        error_formatter = logging.Formatter(
            "%(asctime)s - %(name)s - %(levelname)s - "
            "%(filename)s:%(lineno)d - %(funcName)s() - %(message)s",
            date_format
        )
        error_handler.setFormatter(error_formatter)
        root_logger.addHandler(error_handler)
    
    # Configurar loggers específicos
    configure_specific_loggers()
    
    # Log inicial
    logger = logging.getLogger(__name__)
    logger.info(f"Sistema de logging configurado - Nivel: {log_level}")


def configure_specific_loggers() -> None:
    """
    Configura loggers específicos para diferentes componentes.
    """
    # Reducir verbosidad de librerías externas
    logging.getLogger("urllib3").setLevel(logging.WARNING)
    logging.getLogger("requests").setLevel(logging.WARNING)
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("asyncio").setLevel(logging.WARNING)
    
    # Configurar logger de FastAPI
    logging.getLogger("fastapi").setLevel(logging.INFO)
    logging.getLogger("uvicorn").setLevel(logging.INFO)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING if not DEBUG else logging.INFO)
    
    # Configurar logger de yt-dlp (puede ser muy verboso)
    logging.getLogger("yt_dlp").setLevel(logging.WARNING)
    
    # Configurar logger de Google API
    logging.getLogger("googleapiclient").setLevel(logging.WARNING)
    logging.getLogger("google").setLevel(logging.WARNING)
    
    # Logger específico para nuestra aplicación
    app_logger = logging.getLogger("music_track")
    app_logger.setLevel(logging.DEBUG if DEBUG else logging.INFO)


def get_logger(name: str) -> logging.Logger:
    """
    Obtiene un logger con el nombre especificado.
    
    Args:
        name: Nombre del logger
        
    Returns:
        Logger configurado
    """
    return logging.getLogger(f"music_track.{name}")


class StructuredLogger:
    """
    Logger estructurado para facilitar el análisis de logs.
    """
    
    def __init__(self, name: str):
        self.logger = get_logger(name)
    
    def log_request(self, method: str, path: str, status_code: int, 
                   duration_ms: float, user_id: Optional[str] = None) -> None:
        """
        Log de request HTTP estructurado.
        """
        self.logger.info(
            f"HTTP {method} {path} - {status_code} - {duration_ms:.2f}ms"
            f"{f' - User: {user_id}' if user_id else ''}"
        )
    
    def log_youtube_request(self, video_id: str, action: str, 
                          success: bool, duration_ms: float) -> None:
        """
        Log de request a YouTube estructurado.
        """
        status = "SUCCESS" if success else "FAILED"
        self.logger.info(
            f"YouTube {action} - {video_id} - {status} - {duration_ms:.2f}ms"
        )
    
    def log_database_query(self, query_type: str, table: str, 
                          success: bool, duration_ms: float) -> None:
        """
        Log de query de base de datos estructurado.
        """
        status = "SUCCESS" if success else "FAILED"
        self.logger.info(
            f"DB {query_type} - {table} - {status} - {duration_ms:.2f}ms"
        )
    
    def log_error(self, error: Exception, context: Optional[dict] = None) -> None:
        """
        Log de error estructurado.
        """
        context_str = f" - Context: {context}" if context else ""
        self.logger.error(
            f"Error: {type(error).__name__} - {str(error)}{context_str}",
            exc_info=True
        )


# Instancia global del logger estructurado
structured_logger = StructuredLogger("main")


def log_performance(func_name: str, duration_ms: float, 
                   threshold_ms: float = 1000) -> None:
    """
    Log de performance para funciones que tardan mucho.
    
    Args:
        func_name: Nombre de la función
        duration_ms: Duración en milisegundos
        threshold_ms: Umbral para considerar lento
    """
    logger = get_logger("performance")
    
    if duration_ms > threshold_ms:
        logger.warning(
            f"Slow function: {func_name} took {duration_ms:.2f}ms "
            f"(threshold: {threshold_ms}ms)"
        )
    else:
        logger.debug(f"Function: {func_name} took {duration_ms:.2f}ms")


def log_security_event(event_type: str, details: dict, 
                      severity: str = "INFO") -> None:
    """
    Log de eventos de seguridad.
    
    Args:
        event_type: Tipo de evento (LOGIN, FAILED_AUTH, etc.)
        details: Detalles del evento
        severity: Severidad (INFO, WARNING, ERROR, CRITICAL)
    """
    logger = get_logger("security")
    
    log_method = getattr(logger, severity.lower(), logger.info)
    log_method(f"Security Event: {event_type} - {details}")


if __name__ == "__main__":
    # Prueba del sistema de logging
    setup_logging()
    
    logger = get_logger("test")
    logger.debug("Mensaje de debug")
    logger.info("Mensaje de info")
    logger.warning("Mensaje de warning")
    logger.error("Mensaje de error")
    
    # Prueba del logger estructurado
    structured_logger.log_request("GET", "/api/search", 200, 150.5)
    structured_logger.log_youtube_request("dQw4w9WgXcQ", "GET_STREAM", True, 250.0)
    
    print("Sistema de logging probado correctamente")
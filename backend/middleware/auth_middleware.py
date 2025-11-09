from fastapi import Request, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from services.auth_service import AuthService
import logging
import time
from typing import Optional

logger = logging.getLogger(__name__)
security = HTTPBearer()

class AuthMiddleware(BaseHTTPMiddleware):
    """
    Middleware de autenticación para logging y validación adicional de tokens
    """
    
    # Rutas que no requieren autenticación
    PUBLIC_ROUTES = {
        "/",
        "/docs",
        "/openapi.json",
        "/redoc",
        "/api/search",
        "/api/stream",
        "/api/auth/register",
        "/api/auth/login",
        "/api/auth/logout"
    }
    
    # Rutas que requieren autenticación
    PROTECTED_ROUTES = {
        "/api/favorites",
        "/api/playlists",
        "/api/auth/me",
        "/api/auth/verify-token"
    }
    
    async def dispatch(self, request: Request, call_next):
        start_time = time.time()
        
        # Obtener información de la ruta
        path = request.url.path
        method = request.method
        
        # Verificar si la ruta requiere autenticación
        requires_auth = self._requires_authentication(path)
        user_id = None
        
        if requires_auth:
            try:
                # Extraer token del header Authorization
                auth_header = request.headers.get("Authorization")
                if auth_header and auth_header.startswith("Bearer "):
                    token = auth_header.split(" ")[1]
                    
                    # Verificar token
                    payload = AuthService.verify_token(token)
                    if payload:
                        username = payload.get("sub")
                        user = AuthService.get_user_by_username(username)
                        if user:
                            user_id = user['id']
                            # Agregar información del usuario al request
                            request.state.user = user
                            request.state.user_id = user_id
                        else:
                            logger.warning(f"Token válido pero usuario no encontrado: {username}")
                    else:
                        logger.warning(f"Token inválido en ruta protegida: {path}")
                else:
                    logger.warning(f"Acceso sin token a ruta protegida: {path}")
                    
            except Exception as e:
                logger.error(f"Error en middleware de autenticación: {str(e)}")
        
        # Procesar request
        try:
            response = await call_next(request)
        except Exception as e:
            logger.error(f"Error procesando request {method} {path}: {str(e)}")
            raise
        
        # Calcular tiempo de procesamiento
        process_time = time.time() - start_time
        
        # Log estructurado del request
        self._log_request(method, path, response.status_code, process_time * 1000, user_id)
        
        # Agregar headers de seguridad
        response.headers["X-Process-Time"] = str(process_time)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        
        return response
    
    def _requires_authentication(self, path: str) -> bool:
        """
        Determina si una ruta requiere autenticación
        """
        # Verificar rutas públicas exactas
        if path in self.PUBLIC_ROUTES:
            return False
        
        # Verificar rutas protegidas (prefijos)
        for protected_route in self.PROTECTED_ROUTES:
            if path.startswith(protected_route):
                return True
        
        # Verificar rutas de streaming específicas (GET /api/stream/{id})
        if path.startswith("/api/stream/") and len(path.split("/")) == 4:
            return False
        
        return False
    
    def _log_request(self, method: str, path: str, status_code: int, 
                    duration_ms: float, user_id: Optional[int] = None) -> None:
        """
        Log estructurado de requests
        """
        user_info = f" - User: {user_id}" if user_id else ""
        
        if status_code >= 500:
            logger.error(f"HTTP {method} {path} - {status_code} - {duration_ms:.2f}ms{user_info}")
        elif status_code >= 400:
            logger.warning(f"HTTP {method} {path} - {status_code} - {duration_ms:.2f}ms{user_info}")
        else:
            logger.info(f"HTTP {method} {path} - {status_code} - {duration_ms:.2f}ms{user_info}")


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Middleware básico de rate limiting
    """
    
    def __init__(self, app, calls_per_minute: int = 60):
        super().__init__(app)
        self.calls_per_minute = calls_per_minute
        self.clients = {}  # En producción usar Redis
    
    async def dispatch(self, request: Request, call_next):
        client_ip = request.client.host
        current_time = time.time()
        
        # Limpiar registros antiguos (más de 1 minuto)
        if client_ip in self.clients:
            self.clients[client_ip] = [
                timestamp for timestamp in self.clients[client_ip]
                if current_time - timestamp < 60
            ]
        else:
            self.clients[client_ip] = []
        
        # Verificar límite
        if len(self.clients[client_ip]) >= self.calls_per_minute:
            logger.warning(f"Rate limit exceeded for IP: {client_ip}")
            return Response(
                content="Rate limit exceeded",
                status_code=429,
                headers={"Retry-After": "60"}
            )
        
        # Registrar llamada
        self.clients[client_ip].append(current_time)
        
        response = await call_next(request)
        return response
from datetime import datetime, timedelta
from typing import Optional
from passlib.context import CryptContext
from jose import JWTError, jwt
from config.database import execute_query
from models.schemas import UserCreate, UserResponse

# Configuración de seguridad
SECRET_KEY = "your-secret-key-change-this-in-production"  # En producción usar variable de entorno
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Contexto para hash de contraseñas
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class AuthService:
    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verificar si la contraseña coincide con el hash"""
        return pwd_context.verify(plain_password, hashed_password)
    
    @staticmethod
    def get_password_hash(password: str) -> str:
        """Generar hash de la contraseña"""
        return pwd_context.hash(password)
    
    @staticmethod
    def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
        """Crear token JWT de acceso"""
        to_encode = data.copy()
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=15)
        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
        return encoded_jwt
    
    @staticmethod
    def verify_token(token: str) -> Optional[dict]:
        """Verificar y decodificar token JWT"""
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            username: str = payload.get("sub")
            if username is None:
                return None
            return payload
        except JWTError:
            return None
    
    @staticmethod
    def get_user_by_username(username: str) -> Optional[dict]:
        """Obtener usuario por nombre de usuario"""
        query = "SELECT * FROM users WHERE username = ?"
        result = execute_query(query, (username,))
        return result[0] if result else None
    
    @staticmethod
    def get_user_by_email(email: str) -> Optional[dict]:
        """Obtener usuario por email"""
        query = "SELECT * FROM users WHERE email = ?"
        result = execute_query(query, (email,))
        return result[0] if result else None
    
    @staticmethod
    def get_user_by_id(user_id: int) -> Optional[dict]:
        """Obtener usuario por ID"""
        query = "SELECT * FROM users WHERE id = ?"
        result = execute_query(query, (user_id,))
        return result[0] if result else None
    
    @staticmethod
    def create_user(user_data: UserCreate) -> Optional[UserResponse]:
        """Crear nuevo usuario"""
        # Verificar si el usuario ya existe
        if AuthService.get_user_by_username(user_data.username):
            raise ValueError("El nombre de usuario ya existe")
        
        if AuthService.get_user_by_email(user_data.email):
            raise ValueError("El email ya está registrado")
        
        # Hash de la contraseña
        hashed_password = AuthService.get_password_hash(user_data.password)
        
        # Insertar usuario en la base de datos
        query = """
            INSERT INTO users (username, email, password_hash)
            VALUES (?, ?, ?)
        """
        user_id = execute_query(query, (user_data.username, user_data.email, hashed_password))
        
        if user_id:
            # Obtener el usuario creado
            created_user = AuthService.get_user_by_id(user_id)
            if created_user:
                return UserResponse(
                    id=created_user['id'],
                    username=created_user['username'],
                    email=created_user['email'],
                    created_at=created_user['created_at']
                )
        
        return None
    
    @staticmethod
    def authenticate_user(username: str, password: str) -> Optional[dict]:
        """Autenticar usuario con username y contraseña"""
        user = AuthService.get_user_by_username(username)
        if not user:
            return None
        if not AuthService.verify_password(password, user['password_hash']):
            return None
        return user
    
    @staticmethod
    def get_current_user_from_token(token: str) -> Optional[UserResponse]:
        """Obtener usuario actual desde token JWT"""
        payload = AuthService.verify_token(token)
        if payload is None:
            return None
        
        username = payload.get("sub")
        if username is None:
            return None
        
        user = AuthService.get_user_by_username(username)
        if user is None:
            return None
        
        return UserResponse(
            id=user['id'],
            username=user['username'],
            email=user['email'],
            created_at=user['created_at']
        )
# Music Track

Proyecto personal y casual para buscar música en YouTube, crear playlists y reproducir canciones desde una interfaz sencilla.

## ¿Cómo funciona?
- Backend: FastAPI con SQLite (`backend/`), expone rutas REST bajo `http://localhost:8000/api`.
- Frontend: React + Vite + Tailwind (`frontend/`), cliente moderno con Zustand para estado.
- Autenticación básica: registro/login, playlists, favoritos y búsqueda.

## Ejecución local
Requisitos: `Python 3.12+`, `Node 18+`.

1) Backend
- `cd backend`
- (Opcional) crear venv: `python -m venv venv` y activar
- `pip install -r requirements.txt`
- `python main.py`
- API en `http://localhost:8000/api`

2) Frontend
- `cd frontend`
- `npm install`
- `npm run dev`
- App en `http://localhost:5173`

## Docker (rápido)
Con Docker y Docker Compose:
- `docker compose up --build`
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000/api`

Notas:
- Si necesitas variables, copia `backend/.env.example` a `backend/.env`.
- La base `music_track.db` es SQLite y se usa para datos locales.
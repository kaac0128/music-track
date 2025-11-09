from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class SongBase(BaseModel):
    youtube_id: str
    title: str
    channel: str
    duration: Optional[int] = None
    thumbnail_url: Optional[str] = None

class Song(SongBase):
    id: Optional[int] = None
    added_at: Optional[datetime] = None

class SearchRequest(BaseModel):
    query: str
    max_results: Optional[int] = 5

class SearchResult(BaseModel):
    youtube_id: str
    title: str
    channel: str
    duration: str
    thumbnail_url: str
    view_count: Optional[str] = None
    published_at: Optional[str] = None

class SearchResponse(BaseModel):
    results: List[SearchResult]
    total_results: int

class StreamRequest(BaseModel):
    youtube_id: str

class StreamResponse(BaseModel):
    stream_url: str
    title: str
    channel: str
    duration: Optional[int] = None
    thumbnail_url: Optional[str] = None

class FavoriteRequest(BaseModel):
    youtube_id: str
    title: str
    channel: str
    duration: Optional[int] = None
    thumbnail_url: Optional[str] = None

class FavoriteResponse(BaseModel):
    id: int
    youtube_id: str
    title: str
    channel: str
    duration: Optional[int] = None
    thumbnail_url: Optional[str] = None
    added_at: datetime

class PlaylistCreate(BaseModel):
    name: str
    description: Optional[str] = None

class PlaylistResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    created_at: datetime
    song_count: Optional[int] = 0

class PlaylistSongAdd(BaseModel):
    youtube_id: str
    title: str
    channel: str
    duration: Optional[int] = None
    thumbnail_url: Optional[str] = None

class PlaylistSongResponse(BaseModel):
    id: int
    youtube_id: str
    title: str
    channel: str
    duration: Optional[int] = None
    thumbnail_url: Optional[str] = None
    position: int
    added_at: datetime

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class ErrorResponse(BaseModel):
    error: str
    message: str
    status_code: int
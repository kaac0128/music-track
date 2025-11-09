import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface Song {
  id?: number;
  youtube_id: string;
  title: string;
  channel: string;
  duration?: number;
  thumbnail_url?: string;
  stream_url?: string;
  view_count?: string;
}

export interface PlayerState {
  // Estado del reproductor
  currentSong: Song | null;
  isPlaying: boolean;
  isPaused: boolean;
  isLoading: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  
  // Cola de reproducción
  queue: Song[];
  currentIndex: number;
  shuffle: boolean;
  repeat: 'none' | 'one' | 'all';
  
  // Audio element reference
  audioRef: HTMLAudioElement | null;
  
  // Acciones
  setCurrentSong: (song: Song) => void;
  playSong: (song: Song) => Promise<void>;
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  togglePlayPause: () => Promise<void>;
  setVolume: (volume: number) => void;
  seekTo: (time: number) => void;
  nextSong: () => Promise<void>;
  previousSong: () => Promise<void>;
  setQueue: (songs: Song[], startIndex?: number) => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  setAudioRef: (audio: HTMLAudioElement) => void;
  updateTime: (currentTime: number, duration: number) => void;
  setLoading: (loading: boolean) => void;
}

export const usePlayerStore = create<PlayerState>()(devtools(
  (set, get) => ({
    // Estado inicial
    currentSong: null,
    isPlaying: false,
    isPaused: false,
    isLoading: false,
    volume: 0.7,
    currentTime: 0,
    duration: 0,
    queue: [],
    currentIndex: -1,
    shuffle: false,
    repeat: 'none',
    audioRef: null,
    
    // Acciones
    setCurrentSong: (song: Song) => {
      const { audioRef, currentSong: prevSong } = get();
      
      // Si es una canción diferente, limpiar el audio anterior
      if (prevSong && prevSong.youtube_id !== song.youtube_id && audioRef) {
        console.log(`Cambiando de ${prevSong.title} a ${song.title}`);
        audioRef.pause();
        audioRef.currentTime = 0;
        audioRef.src = '';
      }
      
      set({ currentSong: song, isLoading: true, isPaused: false });
    },
    
    playSong: async (song: Song) => {
      const { setCurrentSong, play } = get();
      setCurrentSong(song);
      await play();
    },
    
    play: async () => {
      const { audioRef, currentSong, isPaused } = get();
      if (!audioRef || !currentSong) return;
      
      try {
        set({ isLoading: true });
        
        // Obtener stream URL si no existe o si es una nueva canción
        if (!currentSong.stream_url) {
          console.log(`Obteniendo stream URL para: ${currentSong.title}`);
          const response = await fetch(`/api/stream/${currentSong.youtube_id}`);
          const data = await response.json();
          
          if (data.stream_url) {
            const updatedSong = { ...currentSong, stream_url: data.stream_url };
            set({ currentSong: updatedSong });
            
            // Limpiar el audio anterior y establecer la nueva URL
            audioRef.pause();
            audioRef.currentTime = 0;
            audioRef.src = data.stream_url;
            audioRef.load(); // Forzar recarga del elemento audio
            
            console.log(`Stream URL establecida: ${data.stream_url}`);
          } else {
            throw new Error('No se pudo obtener la URL del stream');
          }
        } else if (!isPaused) {
          // Si ya tiene stream_url pero no está pausado, verificar si es diferente
          const currentSrc = audioRef.src;
          const expectedSrc = currentSong.stream_url;
          
          if (currentSrc !== expectedSrc) {
            console.log(`Cambiando audio de ${currentSrc} a ${expectedSrc}`);
            audioRef.pause();
            audioRef.currentTime = 0;
            audioRef.src = expectedSrc;
            audioRef.load(); // Forzar recarga del elemento audio
          }
        }
        
        await audioRef.play();
        set({ isPlaying: true, isPaused: false, isLoading: false });
      } catch (error) {
        console.error('Error reproduciendo:', error);
        set({ isPlaying: false, isPaused: false, isLoading: false });
      }
    },
    
    pause: () => {
      const { audioRef } = get();
      if (audioRef) {
        audioRef.pause();
        set({ isPlaying: false, isPaused: true });
      }
    },
    
    stop: () => {
      const { audioRef } = get();
      if (audioRef) {
        audioRef.pause();
        audioRef.currentTime = 0;
        set({ isPlaying: false, isPaused: false, currentTime: 0 });
      }
    },
    
    togglePlayPause: async () => {
      const { isPlaying, play, pause } = get();
      if (isPlaying) {
        pause();
      } else {
        await play();
      }
    },
    
    setVolume: (volume: number) => {
      const { audioRef } = get();
      const clampedVolume = Math.max(0, Math.min(1, volume));
      
      if (audioRef) {
        audioRef.volume = clampedVolume;
      }
      
      set({ volume: clampedVolume });
    },
    
    seekTo: (time: number) => {
      const { audioRef, duration } = get();
      if (audioRef && duration > 0) {
        const clampedTime = Math.max(0, Math.min(duration, time));
        audioRef.currentTime = clampedTime;
        set({ currentTime: clampedTime });
      }
    },
    
    nextSong: async () => {
      const { queue, currentIndex, shuffle, repeat } = get();
      
      if (queue.length === 0) return;
      
      let nextIndex = currentIndex;
      
      if (shuffle) {
        // Reproducción aleatoria
        do {
          nextIndex = Math.floor(Math.random() * queue.length);
        } while (nextIndex === currentIndex && queue.length > 1);
      } else {
        // Reproducción secuencial
        nextIndex = currentIndex + 1;
        
        if (nextIndex >= queue.length) {
          if (repeat === 'all') {
            nextIndex = 0;
          } else {
            return; // No hay más canciones
          }
        }
      }
      
      const nextSong = queue[nextIndex];
      set({ currentSong: nextSong, currentIndex: nextIndex });
      
      // Auto-reproducir la siguiente canción
      const { play } = get();
      await play();
    },
    
    previousSong: async () => {
      const { queue, currentIndex, currentTime } = get();
      
      if (queue.length === 0) return;
      
      // Si han pasado más de 3 segundos, reiniciar la canción actual
      if (currentTime > 3) {
        const { seekTo } = get();
        seekTo(0);
        return;
      }
      
      let prevIndex = currentIndex - 1;
      
      if (prevIndex < 0) {
        prevIndex = queue.length - 1; // Ir a la última canción
      }
      
      const prevSong = queue[prevIndex];
      set({ currentSong: prevSong, currentIndex: prevIndex });
      
      // Auto-reproducir la canción anterior
      const { play } = get();
      await play();
    },
    
    setQueue: (songs: Song[], startIndex = 0) => {
      set({ 
        queue: songs, 
        currentIndex: startIndex,
        currentSong: songs[startIndex] || null
      });
    },
    
    addToQueue: (song: Song) => {
      const { queue } = get();
      set({ queue: [...queue, song] });
    },
    
    removeFromQueue: (index: number) => {
      const { queue, currentIndex } = get();
      const newQueue = queue.filter((_, i) => i !== index);
      
      let newCurrentIndex = currentIndex;
      if (index < currentIndex) {
        newCurrentIndex = currentIndex - 1;
      } else if (index === currentIndex) {
        newCurrentIndex = Math.min(currentIndex, newQueue.length - 1);
      }
      
      set({ 
        queue: newQueue, 
        currentIndex: newCurrentIndex,
        currentSong: newQueue[newCurrentIndex] || null
      });
    },
    
    toggleShuffle: () => {
      set((state) => ({ shuffle: !state.shuffle }));
    },
    
    toggleRepeat: () => {
      set((state) => ({
        repeat: state.repeat === 'none' ? 'all' : 
                state.repeat === 'all' ? 'one' : 'none'
      }));
    },
    
    setAudioRef: (audio: HTMLAudioElement) => {
      const { volume } = get();
      audio.volume = volume;
      set({ audioRef: audio });
    },
    
    updateTime: (currentTime: number, duration: number) => {
      const { currentTime: prevTime } = get();
      // Solo actualizar si ha pasado al menos 1 segundo o si es una diferencia significativa
      if (Math.abs(currentTime - prevTime) >= 1 || duration !== get().duration) {
        set({ currentTime, duration });
      }
    },
    
    setLoading: (loading: boolean) => {
      set({ isLoading: loading });
    },
  }),
  {
    name: 'player-store',
  }
));

// Selectores optimizados para evitar re-renders// Selectores optimizados
export const usePlayerSongState = () => usePlayerStore((state) => ({
  currentSong: state.currentSong,
  isPlaying: state.isPlaying,
  isLoading: state.isLoading,
  playSong: state.playSong,
  togglePlayPause: state.togglePlayPause
}), (a, b) => 
  a.currentSong?.youtube_id === b.currentSong?.youtube_id &&
  a.isPlaying === b.isPlaying &&
  a.isLoading === b.isLoading
);

// Selector específico para el estado de reproducción de una canción
export const useIsCurrentSong = (youtubeId: string) => usePlayerStore(
  (state) => state.currentSong?.youtube_id === youtubeId,
  (a, b) => a === b
);

export const useIsPlaying = () => usePlayerStore(
  (state) => state.isPlaying,
  (a, b) => a === b
);

export const usePlayerTimeState = () => usePlayerStore((state) => ({
  currentTime: state.currentTime,
  duration: state.duration,
  volume: state.volume,
  setVolume: state.setVolume,
  seekTo: state.seekTo
}));
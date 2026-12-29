import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { mapPreviewUrl } from '../utils/osu.js';

const AudioCtx = createContext(null);

export function AudioProvider({ children }) {
  const audioRef = useRef(null);
  const [playingId, setPlayingId] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const [errorId, setErrorId] = useState(null);

  useEffect(() => {
    const audio = new Audio();
    audio.volume = 0.45;
    audio.preload = 'none';
    audioRef.current = audio;

    const handleCanPlay = () => setLoadingId(null);
    const handleEnded = () => {
      setPlayingId(null);
      setLoadingId(null);
    };
    const handleError = () => {
      setErrorId(audio.dataset.mapId ? Number(audio.dataset.mapId) : 'err');
      setPlayingId(null);
      setLoadingId(null);
    };

    audio.addEventListener('playing', handleCanPlay);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('playing', handleCanPlay);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  const stopPreview = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setPlayingId(null);
    setLoadingId(null);
  }, []);

  const togglePreview = useCallback(
    async mapId => {
      const audio = audioRef.current;
      if (!audio || !mapId) return;

      if (playingId === mapId) {
        stopPreview();
        return;
      }

      setErrorId(null);
      setLoadingId(mapId);
      setPlayingId(mapId);
      audio.dataset.mapId = String(mapId);
      audio.src = mapPreviewUrl(mapId);

      try {
        await audio.play();
      } catch {
        setPlayingId(null);
        setLoadingId(null);
        setErrorId(mapId);
      }
    },
    [playingId, stopPreview]
  );

  return (
    <AudioCtx.Provider value={{ playingId, loadingId, errorId, togglePreview, stopPreview }}>
      {children}
    </AudioCtx.Provider>
  );
}

export function useAudioPreview() {
  const ctx = useContext(AudioCtx);
  if (!ctx) throw new Error('useAudioPreview must be used inside AudioProvider');
  return ctx;
}

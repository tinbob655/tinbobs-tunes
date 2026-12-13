import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioSource,
} from 'expo-audio';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Platform } from 'react-native';

import { audioAssets } from '@/data/audioAssets';
import type { Track } from '@/data/models';

interface AudioContextValue {
  activePlayerId: string | null;
  activeQueue: Track[];
  currentIndex: number;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  progress: number;
  error: string | null;
  playTrack: (playerId: string, tracks: Track[], index: number) => void;
  resume: (playerId: string, tracks: Track[]) => void;
  pause: (playerId: string) => void;
  stop: (playerId: string) => void;
  next: (playerId?: string) => void;
  previous: (playerId: string) => void;
  seek: (percentage: number) => void;
  replaceQueue: (playerId: string, tracks: Track[], currentFileName?: string) => void;
  syncQueue: (playerId: string, tracks: Track[]) => void;
}

const unavailableAudioValue: AudioContextValue = {
  activePlayerId: null,
  activeQueue: [],
  currentIndex: 0,
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  progress: 0,
  error: null,
  playTrack: () => undefined,
  resume: () => undefined,
  pause: () => undefined,
  stop: () => undefined,
  next: () => undefined,
  previous: () => undefined,
  seek: () => undefined,
  replaceQueue: () => undefined,
  syncQueue: () => undefined,
};

const AudioContext = createContext<AudioContextValue>(unavailableAudioValue);

function subscribeToClientAvailability() {
  return () => undefined;
}

function getClientAvailability() {
  return Platform.OS !== 'web' || typeof Audio !== 'undefined';
}

function getServerAvailability() {
  return false;
}

export function AudioProvider({ children }: React.PropsWithChildren) {
  const isClientAvailable = useSyncExternalStore(
    subscribeToClientAvailability,
    getClientAvailability,
    getServerAvailability,
  );

  if (!isClientAvailable) {
    return <AudioContext.Provider value={unavailableAudioValue}>{children}</AudioContext.Provider>;
  }

  return <AudioPlayerProvider>{children}</AudioPlayerProvider>;
}

function AudioPlayerProvider({ children }: React.PropsWithChildren) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const [activePlayerId, setActivePlayerId] = useState<string | null>(null);
  const [activeQueue, setActiveQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const queueRef = useRef<Track[]>([]);
  const indexRef = useRef(0);
  const ownerRef = useRef<string | null>(null);
  const playingRef = useRef(status.playing);

  useEffect(() => {
    playingRef.current = status.playing;
  }, [status.playing]);

  const reportError = useCallback((cause: unknown) => {
    const message = cause instanceof Error ? cause.message : String(cause);
    console.error('Audio playback failed.', cause);
    setError(`Audio playback failed: ${message}`);
  }, []);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'doNotMix',
      shouldPlayInBackground: true,
    }).catch(reportError);
  }, [reportError]);

  const playTrack = useCallback(
    (playerId: string, tracks: Track[], index: number, shouldPlay = true) => {
      const track = tracks[index];
      if (!track) return;

      const source: AudioSource | undefined = audioAssets[track.fileName];
      if (source === undefined || source === null) {
        reportError(new Error(`Audio asset is missing: ${track.fileName}`));
        return;
      }

      try {
        queueRef.current = tracks;
        indexRef.current = index;
        ownerRef.current = playerId;
        setActiveQueue(tracks);
        setCurrentIndex(index);
        setActivePlayerId(playerId);
        setError(null);
        player.replace(source);
        if (shouldPlay) player.play();
        else player.pause();
      } catch (cause) {
        reportError(cause);
      }
    },
    [player, reportError],
  );

  const resume = useCallback(
    (playerId: string, tracks: Track[]) => {
      if (ownerRef.current === playerId && queueRef.current.length > 0) {
        setError(null);
        player.play();
      } else {
        playTrack(playerId, tracks, 0);
      }
    },
    [playTrack, player],
  );

  const pause = useCallback((playerId: string) => {
    if (ownerRef.current !== playerId) return;
    player.pause();
  }, [player]);

  const stop = useCallback((playerId: string) => {
    if (ownerRef.current !== playerId) return;
    player.pause();
    player.seekTo(0).catch(reportError);
  }, [player, reportError]);

  const next = useCallback((playerId?: string) => {
    if (playerId && ownerRef.current !== playerId) return;
    const nextIndex = indexRef.current + 1;
    if (ownerRef.current && nextIndex < queueRef.current.length) {
      playTrack(ownerRef.current, queueRef.current, nextIndex);
    }
  }, [playTrack]);

  const previous = useCallback((playerId: string) => {
    if (ownerRef.current !== playerId) return;
    if (!Number.isFinite(status.currentTime) || status.currentTime > 5 || indexRef.current === 0) {
      player.seekTo(0).catch(reportError);
      return;
    }
    if (ownerRef.current) {
      playTrack(ownerRef.current, queueRef.current, indexRef.current - 1);
    }
  }, [playTrack, player, reportError, status.currentTime]);

  const seek = useCallback(
    (percentage: number) => {
      if (
        !status.isLoaded ||
        !Number.isFinite(status.duration) ||
        status.duration <= 0 ||
        !Number.isFinite(percentage)
      ) {
        return;
      }

      const clamped = Math.max(0, Math.min(100, percentage));
      const target = Math.min(status.duration, Math.max(0, (clamped / 100) * status.duration));
      player.seekTo(target).catch(reportError);
    },
    [player, reportError, status.duration, status.isLoaded],
  );

  const replaceQueue = useCallback(
    (playerId: string, tracks: Track[], currentFileName?: string) => {
      if (ownerRef.current !== playerId) return;
      const nextIndex = currentFileName
        ? tracks.findIndex((track) => track.fileName === currentFileName)
        : indexRef.current;
      queueRef.current = tracks;
      setActiveQueue(tracks);
      if (nextIndex >= 0) {
        indexRef.current = nextIndex;
        setCurrentIndex(nextIndex);
      }
    },
    [],
  );

  const syncQueue = useCallback(
    (playerId: string, tracks: Track[]) => {
      if (ownerRef.current !== playerId) return;
      const currentFileName = queueRef.current[indexRef.current]?.fileName;
      const nextIndex = currentFileName
        ? tracks.findIndex((track) => track.fileName === currentFileName)
        : -1;

      if (tracks.length === 0) {
        queueRef.current = [];
        indexRef.current = 0;
        ownerRef.current = null;
        setActiveQueue([]);
        setCurrentIndex(0);
        setActivePlayerId(null);
        player.clearLockScreenControls();
        player.pause();
        player.replace(null);
        return;
      }

      if (nextIndex >= 0) {
        queueRef.current = tracks;
        indexRef.current = nextIndex;
        setActiveQueue(tracks);
        setCurrentIndex(nextIndex);
        return;
      }

      playTrack(
        playerId,
        tracks,
        Math.min(indexRef.current, tracks.length - 1),
        playingRef.current,
      );
    },
    [playTrack, player],
  );

  const currentTrack = activeQueue[currentIndex];
  useEffect(() => {
    if (!currentTrack) return;

    player.setActiveForLockScreen(
      true,
      {
        title: currentTrack.trackName,
        artist: 'Tinbob',
        albumTitle: "Tinbob's Tunes",
      },
      { showNextTrack: true, showPreviousTrack: true },
    );
  }, [currentTrack, player]);

  useEffect(() => {
    if (status.didJustFinish) next();
  }, [next, status.didJustFinish]);

  const value = useMemo<AudioContextValue>(
    () => ({
      activePlayerId,
      activeQueue,
      currentIndex,
      currentTime: status.currentTime,
      duration: status.duration,
      isPlaying: status.playing,
      progress:
        Number.isFinite(status.currentTime) &&
        Number.isFinite(status.duration) &&
        status.duration > 0
          ? (status.currentTime / status.duration) * 100
          : 0,
      error,
      playTrack,
      resume,
      pause,
      stop,
      next,
      previous,
      seek,
      replaceQueue,
      syncQueue,
    }),
    [
      activePlayerId,
      activeQueue,
      currentIndex,
      error,
      next,
      pause,
      playTrack,
      previous,
      replaceQueue,
      resume,
      seek,
      status.currentTime,
      status.duration,
      status.playing,
      stop,
      syncQueue,
    ],
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudioPlayback(): AudioContextValue {
  return useContext(AudioContext);
}

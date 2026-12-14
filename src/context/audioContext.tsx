import {
  createAudioPlaylist,
  setAudioModeAsync,
  useAudioPlaylist,
  useAudioPlaylistStatus,
  type AudioPlaylist,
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
  const initialPlayer = useAudioPlaylist({ sources: [], updateInterval: 250 });
  const [player, setPlayer] = useState(initialPlayer);
  const status = useAudioPlaylistStatus(player);
  const [activePlayerId, setActivePlayerId] = useState<string | null>(null);
  const [activeQueue, setActiveQueue] = useState<Track[]>([]);
  const [error, setError] = useState<string | null>(null);
  const queueRef = useRef<Track[]>([]);
  const indexRef = useRef(0);
  const ownerRef = useRef<string | null>(null);
  const shouldPlayRef = useRef(false);
  const audioModePromiseRef = useRef<Promise<void> | null>(null);
  const playerRef = useRef<AudioPlaylist>(initialPlayer);

  useEffect(
    () => () => {
      if (playerRef.current !== initialPlayer) {
        playerRef.current.clearLockScreenControls();
        playerRef.current.release();
      }
    },
    [initialPlayer],
  );

  const reportError = useCallback((cause: unknown) => {
    const message = cause instanceof Error ? cause.message : String(cause);
    console.error('Audio playback failed.', cause);
    setError(`Audio playback failed: ${message}`);
  }, []);

  const ensureAudioMode = useCallback(() => {
    if (!audioModePromiseRef.current) {
      audioModePromiseRef.current = setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'doNotMixPersistent',
        shouldPlayInBackground: true,
      }).catch((cause: unknown) => {
        audioModePromiseRef.current = null;
        throw cause;
      });
    }

    return audioModePromiseRef.current;
  }, []);

  useEffect(() => {
    ensureAudioMode().catch(reportError);
  }, [ensureAudioMode, reportError]);

  const metadataForTrack = useCallback(
    (track: Track) => ({
      title: track.trackName,
      artist: 'Tinbob',
      albumTitle: "Tinbob's Tunes",
    }),
    [],
  );

  const activateMediaSession = useCallback(
    (track: Track) => {
      playerRef.current.setActiveForLockScreen(true, metadataForTrack(track), {
        showNextTrack: true,
        showPreviousTrack: true,
        showSeekForward: true,
        showSeekBackward: true,
        seekForwardIntervalSeconds: 10,
        seekBackwardIntervalSeconds: 10,
      });
    },
    [metadataForTrack],
  );

  const loadQueue = useCallback(
    (tracks: Track[], index: number) => {
      const sources: AudioSource[] = [];
      for (const track of tracks) {
        const source = audioAssets[track.fileName];
        if (source === undefined || source === null) {
          reportError(new Error(`Audio asset is missing: ${track.fileName}`));
          return false;
        }
        sources.push(source);
      }

      let nextPlayer: AudioPlaylist | null = null;
      try {
        nextPlayer =
          tracks.length > 0
            ? createAudioPlaylist({ sources, updateInterval: 250 })
            : initialPlayer;
        if (nextPlayer !== initialPlayer && index > 0) nextPlayer.skipTo(index);
      } catch (cause) {
        if (nextPlayer && nextPlayer !== initialPlayer) nextPlayer.release();
        reportError(cause);
        return false;
      }

      const previousPlayer = playerRef.current;
      previousPlayer.pause();
      previousPlayer.clearLockScreenControls();
      playerRef.current = nextPlayer;
      setPlayer(nextPlayer);
      if (previousPlayer !== initialPlayer) previousPlayer.release();

      queueRef.current = tracks;
      indexRef.current = index;
      setActiveQueue(tracks);
      setError(null);
      return true;
    },
    [initialPlayer, reportError],
  );

  const startPlaybackWhenReady = useCallback(
    (playerId: string) => {
      const startPlayback = () => {
        if (ownerRef.current !== playerId || !shouldPlayRef.current) return;
        const track = queueRef.current[indexRef.current];
        if (!track) return;
        activateMediaSession(track);
        playerRef.current.play();
      };

      if (Platform.OS === 'web') {
        startPlayback();
        return;
      }

      void ensureAudioMode().then(startPlayback).catch(reportError);
    },
    [activateMediaSession, ensureAudioMode, reportError],
  );

  const playTrack = useCallback(
    (playerId: string, tracks: Track[], index: number) => {
      const track = tracks[index];
      if (!track || !loadQueue(tracks, index)) return;

      ownerRef.current = playerId;
      shouldPlayRef.current = true;
      setActivePlayerId(playerId);
      startPlaybackWhenReady(playerId);
    },
    [loadQueue, startPlaybackWhenReady],
  );

  const resume = useCallback(
    (playerId: string, tracks: Track[]) => {
      if (ownerRef.current !== playerId || queueRef.current.length === 0) {
        playTrack(playerId, tracks, 0);
        return;
      }

      shouldPlayRef.current = true;
      setError(null);
      startPlaybackWhenReady(playerId);
    },
    [playTrack, startPlaybackWhenReady],
  );

  const pause = useCallback(
    (playerId: string) => {
      if (ownerRef.current !== playerId) return;
      shouldPlayRef.current = false;
      playerRef.current.pause();
    },
    [],
  );

  const stop = useCallback(
    (playerId: string) => {
      if (ownerRef.current !== playerId) return;
      shouldPlayRef.current = false;
      playerRef.current.pause();
      playerRef.current.seekTo(0).catch(reportError);
    },
    [reportError],
  );

  const next = useCallback(
    (playerId?: string) => {
      if (playerId && ownerRef.current !== playerId) return;
      if (indexRef.current >= queueRef.current.length - 1) return;
      indexRef.current += 1;
      playerRef.current.next();
    },
    [],
  );

  const previous = useCallback(
    (playerId: string) => {
      if (ownerRef.current !== playerId) return;
      if (!Number.isFinite(status.currentTime) || status.currentTime > 5 || indexRef.current === 0) {
        playerRef.current.seekTo(0).catch(reportError);
        return;
      }
      indexRef.current -= 1;
      playerRef.current.previous();
    },
    [reportError, status.currentTime],
  );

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
      playerRef.current.seekTo(target).catch(reportError);
    },
    [reportError, status.duration, status.isLoaded],
  );

  const replaceQueue = useCallback(
    (playerId: string, tracks: Track[], currentFileName?: string) => {
      if (ownerRef.current !== playerId) return;
      const currentTrackFile =
        currentFileName ?? queueRef.current[indexRef.current]?.fileName;
      const nextIndex = currentTrackFile
        ? tracks.findIndex((track) => track.fileName === currentTrackFile)
        : indexRef.current;
      const boundedIndex = Math.max(0, Math.min(nextIndex, tracks.length - 1));
      const resumePlayback = shouldPlayRef.current;

      if (!loadQueue(tracks, boundedIndex)) return;
      shouldPlayRef.current = resumePlayback;
      if (resumePlayback) startPlaybackWhenReady(playerId);
      if (tracks.length === 0) {
        ownerRef.current = null;
        shouldPlayRef.current = false;
        setActivePlayerId(null);
        playerRef.current.clearLockScreenControls();
      }
    },
    [loadQueue, startPlaybackWhenReady],
  );

  const syncQueue = useCallback(
    (playerId: string, tracks: Track[]) => {
      if (ownerRef.current !== playerId) return;
      const unchangedMembership =
        tracks.length === queueRef.current.length &&
        tracks.every((track) => queueRef.current.some((queued) => queued.fileName === track.fileName));
      if (unchangedMembership) return;

      const currentFileName = queueRef.current[indexRef.current]?.fileName;
      const nextIndex = currentFileName
        ? tracks.findIndex((track) => track.fileName === currentFileName)
        : -1;
      const boundedIndex =
        tracks.length === 0 ? 0 : nextIndex >= 0 ? nextIndex : Math.min(indexRef.current, tracks.length - 1);
      const resumePlayback = shouldPlayRef.current;

      if (!loadQueue(tracks, boundedIndex)) return;
      if (tracks.length === 0) {
        ownerRef.current = null;
        shouldPlayRef.current = false;
        setActivePlayerId(null);
        playerRef.current.clearLockScreenControls();
        return;
      }
      if (resumePlayback) startPlaybackWhenReady(playerId);
    },
    [loadQueue, startPlaybackWhenReady],
  );

  useEffect(() => {
    indexRef.current = status.currentIndex;
  }, [status.currentIndex]);

  useEffect(() => {
    const currentTrack = activeQueue[status.currentIndex];
    if (!currentTrack || ownerRef.current === null) return;

    void ensureAudioMode()
      .then(() => {
        if (ownerRef.current === null) return;
        playerRef.current.updateLockScreenMetadata(metadataForTrack(currentTrack));
      })
      .catch(reportError);
  }, [
    activeQueue,
    ensureAudioMode,
    metadataForTrack,
    player,
    reportError,
    status.currentIndex,
  ]);

  const currentIndex =
    activePlayerId === null ? 0 : Math.min(status.currentIndex, Math.max(activeQueue.length - 1, 0));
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
          ? Math.max(0, Math.min(100, (status.currentTime / status.duration) * 100))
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

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

import type { Playlist, Track } from '@/data/models';

const STORAGE_KEY = 'tunesPlaylists';

interface PlaylistContextValue {
  playlists: Playlist[];
  isLoaded: boolean;
  storageError: string | null;
  createPlaylist: (name: string) => void;
  deletePlaylist: (name: string) => void;
  addTrackToPlaylist: (playlistName: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistName: string, fileName: string) => void;
}

const PlaylistContext = createContext<PlaylistContextValue | null>(null);

export function PlaylistProvider({ children }: React.PropsWithChildren) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const playlistsRef = useRef<Playlist[]>([]);

  useEffect(() => {
    let active = true;

    async function loadPlaylists() {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed: unknown = stored ? JSON.parse(stored) : [];
        if (!isPlaylistList(parsed)) {
          throw new Error('Saved playlists have an invalid format.');
        }
        if (active) {
          playlistsRef.current = parsed;
          setPlaylists(playlistsRef.current);
          setStorageReady(true);
          setIsLoaded(true);
        }
      } catch (error) {
        console.error('Unable to load saved playlists.', error);
        if (active) {
          setStorageError('Saved playlists could not be loaded.');
          setIsLoaded(true);
        }
      }
    }

    void loadPlaylists();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !storageReady) return;

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(playlists)).then(
      () => setStorageError(null),
      (error: unknown) => {
        console.error('Unable to save playlists.', error);
        setStorageError('Playlist changes could not be saved.');
      },
    );
  }, [isLoaded, playlists, storageReady]);

  function updatePlaylists(update: (current: Playlist[]) => Playlist[]) {
    const next = update(playlistsRef.current);
    playlistsRef.current = next;
    setPlaylists(next);
  }

  function createPlaylist(name: string) {
    if (playlistsRef.current.some((playlist) => playlist.name === name)) {
      throw new Error('A playlist with that name already exists.');
    }
    updatePlaylists((current) => [{ name, tracks: [] }, ...current]);
  }

  function deletePlaylist(name: string) {
    updatePlaylists((current) => current.filter((playlist) => playlist.name !== name));
  }

  function addTrackToPlaylist(playlistName: string, track: Track) {
    const playlist = playlistsRef.current.find((item) => item.name === playlistName);
    if (!playlist) throw new Error(`Could not find playlist "${playlistName}".`);
    if (playlist.tracks.some((item) => item.fileName === track.fileName)) {
      throw new Error('Track already in playlist.');
    }

    updatePlaylists((current) =>
      current.map((item) =>
        item.name === playlistName ? { ...item, tracks: [...item.tracks, track] } : item,
      ),
    );
  }

  function removeTrackFromPlaylist(playlistName: string, fileName: string) {
    const playlist = playlistsRef.current.find((item) => item.name === playlistName);
    if (!playlist) throw new Error(`Could not find playlist "${playlistName}".`);
    if (!playlist.tracks.some((track) => track.fileName === fileName)) {
      throw new Error(`Could not find track "${fileName}" in playlist "${playlistName}".`);
    }

    updatePlaylists((current) =>
      current.map((item) =>
        item.name === playlistName
          ? { ...item, tracks: item.tracks.filter((track) => track.fileName !== fileName) }
          : item,
      ),
    );
  }

  return (
    <PlaylistContext.Provider
      value={{
        playlists,
        isLoaded,
        storageError,
        createPlaylist,
        deletePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
      }}
    >
      {children}
    </PlaylistContext.Provider>
  );
}

export function usePlaylist(): PlaylistContextValue {
  const context = useContext(PlaylistContext);
  if (!context) throw new Error('usePlaylist must be used within PlaylistProvider.');
  return context;
}

function isPlaylistList(value: unknown): value is Playlist[] {
  return (
    Array.isArray(value) &&
    value.every(
      (playlist) =>
        isRecord(playlist) &&
        typeof playlist.name === 'string' &&
        Array.isArray(playlist.tracks) &&
        playlist.tracks.every(isTrack),
    )
  );
}

function isTrack(value: unknown): value is Track {
  return (
    isRecord(value) &&
    typeof value.fileName === 'string' &&
    typeof value.trackName === 'string' &&
    typeof value.artwork === 'string'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

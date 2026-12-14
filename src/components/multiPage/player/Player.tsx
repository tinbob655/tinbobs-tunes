import { Link } from 'expo-router';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type GestureResponderEvent,
  type PressableInstance,
} from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { SymbolView } from 'expo-symbols';

import { useAudioPlayback } from '@/context/audioContext';
import { usePlaylist } from '@/context/playlistContext';
import { coverAssets } from '@/data/coverAssets';
import type { Track } from '@/data/models';
import { Colors, Styles } from '@/styles/styles';

interface PlayerProps {
  id: string;
  tracks: Track[];
  playlistName?: string;
  allowShuffle?: boolean;
  compact?: boolean;
}

export default function Player({
  id,
  tracks,
  playlistName,
  allowShuffle = false,
  compact = false,
}: PlayerProps) {
  const playback = useAudioPlayback();
  const { syncQueue } = playback;
  const { playlists, addTrackToPlaylist, removeTrackFromPlaylist } = usePlaylist();
  const [shuffleState, setShuffleState] = useState<{
    sourceTracks: Track[];
    orderedTracks: Track[];
  } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [progressWidth, setProgressWidth] = useState(0);
  const progressBarRef = useRef<PressableInstance>(null);

  const isShuffling = shuffleState?.sourceTracks === tracks;
  const orderedTracks = isShuffling ? shuffleState.orderedTracks : tracks;
  const shuffling = Boolean(isShuffling && orderedTracks !== tracks);
  const isActive = playback.activePlayerId === id;
  const currentTracks = isActive ? playback.activeQueue : orderedTracks;
  const currentIndex = isActive ? playback.currentIndex : 0;
  const currentTrack = currentTracks[currentIndex] ?? orderedTracks[0];
  const progress = isActive ? playback.progress : 0;
  const currentTime = isActive ? playback.currentTime : 0;
  const duration = isActive ? playback.duration : 0;
  const isPlaying = isActive && playback.isPlaying;
  const artworkSource = currentTrack ? coverAssets[currentTrack.artwork] : undefined;
  const error = isActive ? playback.error : null;
  const trackCount = tracks.length;

  useEffect(() => {
    syncQueue(id, tracks);
  }, [id, syncQueue, tracks]);

  if (tracks.length === 0 || !currentTrack) {
    return (
      <View style={Styles.section}>
        <Text style={Styles.mutedText}>This playlist is empty.</Text>
        <Text style={Styles.bodyText}>Add songs from the albums or singles pages.</Text>
        <View style={Styles.playerControls}>
          <Link href="/albums" style={Styles.primaryButton}>
            <Text style={Styles.primaryButtonText}>Browse albums</Text>
          </Link>
          <Link href="/singles" style={Styles.primaryButton}>
            <Text style={Styles.primaryButtonText}>Browse singles</Text>
          </Link>
        </View>
      </View>
    );
  }

  const handleProgressPress = (event: GestureResponderEvent) => {
    if (
      !Number.isFinite(progressWidth) ||
      progressWidth <= 0 ||
      !isActive
    ) {
      return;
    }

    const seekFromLeft = (left: number, x: number) => {
      playback.seek(((x - left) / progressWidth) * 100);
    };

    if (
      Platform.OS === 'web' &&
      'clientX' in event.nativeEvent &&
      typeof event.nativeEvent.clientX === 'number' &&
      Number.isFinite(event.nativeEvent.clientX)
    ) {
      const clientX = event.nativeEvent.clientX;
      progressBarRef.current?.measureInWindow((left) => seekFromLeft(left, clientX));
      return;
    }

    if (Number.isFinite(event.nativeEvent.locationX)) {
      playback.seek((event.nativeEvent.locationX / progressWidth) * 100);
      return;
    }

    if (Number.isFinite(event.nativeEvent.pageX)) {
      const pageX = event.nativeEvent.pageX;
      progressBarRef.current?.measureInWindow((left) => seekFromLeft(left, pageX));
    }
  };

  const seekFromNativeTouch = (event: GestureResponderEvent) => {
    if (
      isActive &&
      Number.isFinite(progressWidth) &&
      progressWidth > 0 &&
      Number.isFinite(event.nativeEvent.locationX)
    ) {
      playback.seek((event.nativeEvent.locationX / progressWidth) * 100);
    }
  };

  const toggleShuffle = () => {
    if (tracks.length < 2) return;
    const activeTrackFile = isActive ? currentTrack.fileName : undefined;
    const nextShuffling = !shuffling;
    const nextTracks = nextShuffling ? shuffleArray(tracks) : tracks;
    setShuffleState(nextShuffling ? { sourceTracks: tracks, orderedTracks: nextTracks } : null);
    playback.replaceQueue(id, nextTracks, activeTrackFile);
  };

  const addCurrentTrack = (playlistNameToAdd: string) => {
    try {
      addTrackToPlaylist(playlistNameToAdd, currentTrack);
      setFeedback(`Added to "${playlistNameToAdd}"`);
    } catch (cause) {
      setFeedback(cause instanceof Error ? cause.message : 'Track could not be added.');
    }
  };

  const removeTrack = (track: Track) => {
    if (!playlistName) return;
    try {
      removeTrackFromPlaylist(playlistName, track.fileName);
    } catch (cause) {
      setFeedback(cause instanceof Error ? cause.message : 'Track could not be removed.');
    }
  };

  const handlePlay = () => {
    if (isActive && isPlaying) {
      playback.pause(id);
    } else {
      playback.resume(id, orderedTracks);
    }
  };

  const timeLabel = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${remainder}`;
  };

  const playerCardStyle = compact
    ? [Styles.player, Styles.playerCompact]
    : Styles.player;
  const playerStatus = !isActive ? 'READY TO PLAY' : isPlaying ? 'NOW PLAYING' : 'PAUSED';
  const playerHeading = (
    <View style={Styles.playerHeader}>
      <View style={Styles.nowPlayingRow}>
        <View style={[Styles.liveDot, !isPlaying && Styles.liveDotIdle]} />
        <Text style={[Styles.nowLabel, isPlaying && Styles.nowLabelActive]}>{playerStatus}</Text>
        {shuffling && <Text style={Styles.shuffleStatus}>SHUFFLE</Text>}
      </View>
      <Text style={Styles.playerCounter}>
        {currentIndex + 1} / {trackCount}
      </Text>
    </View>
  );
  const playerTitle = (
    <>
      <Text numberOfLines={2} style={Styles.playerTrackName}>
        {currentTrack.trackName}
      </Text>
      <Text style={Styles.playerArtist}>Tinbob</Text>
    </>
  );

  return (
    <View style={playerCardStyle}>
      {compact ? (
        <View style={Styles.playerCompactTop}>
          {artworkSource && (
            <Image source={artworkSource} style={[Styles.playerArtwork, Styles.playerCompactArtwork]} />
          )}
          <View style={Styles.playerCompactHeader}>
            {playerHeading}
            {playerTitle}
          </View>
        </View>
      ) : (
        <>
          {artworkSource && <Image source={artworkSource} style={Styles.playerArtwork} />}
          {playerHeading}
          {playerTitle}
        </>
      )}

      {Platform.OS === 'web' ? (
        <Pressable
          ref={progressBarRef}
          accessibilityRole="adjustable"
          accessibilityLabel="Track progress"
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)}
          onPress={handleProgressPress}
          hitSlop={{ top: 10, bottom: 10 }}
          style={Styles.progressContainer}
        >
          <ProgressTrack progress={progress} />
        </Pressable>
      ) : (
        <View
          accessibilityRole="adjustable"
          accessibilityLabel="Track progress"
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => isActive}
          onResponderGrant={seekFromNativeTouch}
          onResponderMove={seekFromNativeTouch}
          onResponderRelease={seekFromNativeTouch}
          style={Styles.progressContainer}
        >
          <ProgressTrack progress={progress} />
        </View>
      )}
      <View style={Styles.timeRow}>
        <Text style={Styles.playerTime}>{timeLabel(currentTime)}</Text>
        <Text style={Styles.playerTime}>{timeLabel(duration)}</Text>
      </View>

      <View style={Styles.playerControls}>
        <PlayerControlButton
          accessibilityLabel="Previous track"
          disabled={!isActive}
          icon="previous"
          onPress={() => playback.previous(id)}
        />
        <PlayerControlButton
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
          icon={isPlaying ? 'pause' : 'play'}
          onPress={handlePlay}
          primary
        />
        {allowShuffle && (
          <PlayerControlButton
            accessibilityLabel={shuffling ? 'Turn shuffle off' : 'Shuffle'}
            active={shuffling}
            disabled={tracks.length < 2}
            icon="shuffle"
            onPress={toggleShuffle}
          />
        )}
        <PlayerControlButton
          accessibilityLabel="Stop"
          disabled={!isActive}
          icon="stop"
          onPress={() => playback.stop(id)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add to playlist"
          onPress={() => {
            setFeedback(null);
            setShowAddModal(true);
          }}
          style={Styles.playerButton}
        >
          <SymbolView
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            size={18}
            tintColor={Colors.text}
          />
        </Pressable>
        <PlayerControlButton
          accessibilityLabel="Next track"
          disabled={!isActive || currentIndex >= currentTracks.length - 1}
          icon="next"
          onPress={() => playback.next(id)}
        />
      </View>

      {error && <Text style={Styles.playbackError}>{error}</Text>}
      {feedback && <Text style={Styles.playbackError}>{feedback}</Text>}

      {(currentTracks.length > 1 || playlistName) && (
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          style={Styles.trackList}
          keyboardShouldPersistTaps="handled"
        >
          {currentTracks.map((track, index) => {
            const active = isActive && index === currentIndex;
            return (
              <View
                key={track.fileName}
                style={[Styles.trackRow, active && Styles.activeTrackRow]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Play ${track.trackName}`}
                  onPress={() => playback.playTrack(id, currentTracks, index)}
                  style={Styles.trackButton}
                >
                  <Text style={[Styles.trackNumber, active && Styles.activeTrackText]}>
                    {index + 1}
                  </Text>
                  <Text numberOfLines={1} style={[Styles.trackTitle, active && Styles.activeTrackText]}>
                    {track.trackName}
                  </Text>
                </Pressable>
                {playlistName && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${track.trackName}`}
                    onPress={() => removeTrack(track)}
                  >
                    <Text style={Styles.removeTrack}>×</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}

      <Modal
        animationType="fade"
        onRequestClose={() => setShowAddModal(false)}
        transparent
        visible={showAddModal}
      >
        <Pressable style={Styles.modalBackdrop} onPress={() => setShowAddModal(false)}>
          <Pressable style={Styles.modalCard} onPress={(event) => event.stopPropagation()}>
            <View style={Styles.modalTitleRow}>
              <Text style={Styles.modalTitle}>Add to Playlist</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={() => setShowAddModal(false)}
              >
                <Text style={Styles.modalClose}>×</Text>
              </Pressable>
            </View>
            <Text style={Styles.bodyText}>{currentTrack.trackName}</Text>
            {feedback && <Text style={Styles.mutedText}>{feedback}</Text>}
            {playlists.length === 0 ? (
              <Text style={Styles.bodyText}>
                You have no playlists yet. Create one from the Playlists tab.
              </Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 10 }}>
                {playlists.map((playlist) => (
                  <Pressable
                    key={playlist.name}
                    onPress={() => addCurrentTrack(playlist.name)}
                    style={Styles.playlistRow}
                  >
                    <Text style={Styles.playlistName}>{playlist.name}</Text>
                    <Text style={Styles.mutedText}>{playlist.tracks.length} tracks</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

type PlayerIcon = 'next' | 'pause' | 'play' | 'previous' | 'shuffle' | 'stop';

function ProgressTrack({ progress }: { progress: number }) {
  return (
    <View pointerEvents="none" style={Styles.progressTrack}>
      <View style={[Styles.progressFill, { width: `${progress}%` }]} />
      <View style={[Styles.progressThumb, { left: `${progress}%` }]} />
    </View>
  );
}

const playerIcons = {
  previous: { ios: 'backward.end.fill', android: 'skip_previous', web: 'skip_previous' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
  shuffle: { ios: 'shuffle', android: 'shuffle', web: 'shuffle' },
  stop: { ios: 'stop.fill', android: 'stop', web: 'stop' },
  next: { ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' },
} as const;

interface PlayerControlButtonProps {
  accessibilityLabel: string;
  icon: PlayerIcon;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  primary?: boolean;
}

function PlayerControlButton({
  accessibilityLabel,
  icon,
  onPress,
  active = false,
  disabled = false,
  primary = false,
}: PlayerControlButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      style={[
        Styles.playerButton,
        primary && Styles.primaryPlayerButton,
        active && Styles.activePlayerButton,
        disabled && Styles.disabledButton,
      ]}
    >
      <SymbolView
        name={playerIcons[icon]}
        size={primary ? 22 : 17}
        tintColor={
          primary ? '#10150c' : active ? Colors.primary : icon === 'stop' ? Colors.muted : Colors.text
        }
      />
    </Pressable>
  );
}

function shuffleArray<T>(items: T[]): T[] {
  const shuffled = [...items];
  if (shuffled.length < 2) return shuffled;

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }

  if (shuffled.every((item, index) => item === items[index])) {
    [shuffled[0], shuffled[shuffled.length - 1]] = [
      shuffled[shuffled.length - 1],
      shuffled[0],
    ];
  }

  return shuffled;
}

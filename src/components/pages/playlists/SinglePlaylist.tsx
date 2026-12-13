import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import Player from '@/components/multiPage/player/Player';
import type { Playlist } from '@/data/models';
import { Styles } from '@/styles/styles';

interface SinglePlaylistProps {
  playlist: Playlist;
  onDelete: () => void;
}

export default function SinglePlaylist({ playlist, onDelete }: SinglePlaylistProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View>
      <View style={Styles.playlistTitleRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${expanded ? 'Collapse' : 'Expand'} ${playlist.name}`}
          onPress={() => setExpanded((previous) => !previous)}
          style={{ flex: 1, paddingVertical: 8 }}
        >
          <Text style={Styles.sectionTitle}>{playlist.name}</Text>
        </Pressable>
        <View style={Styles.playlistActions}>
          <Text style={Styles.mutedText}>{playlist.tracks.length} tracks</Text>
          <Text style={Styles.playlistChevron}>{expanded ? '⌄' : '›'}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Delete ${playlist.name}`}
            onPress={onDelete}
          >
            <Text style={Styles.deleteButton}>×</Text>
          </Pressable>
        </View>
      </View>
      {expanded && (
        <Player
          id={`playlist:${playlist.name}`}
          tracks={playlist.tracks}
          playlistName={playlist.name}
          allowShuffle
          compact
        />
      )}
    </View>
  );
}

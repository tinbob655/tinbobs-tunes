import { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';

import PageHeader from '@/components/multiPage/PageHeader';
import Player from '@/components/multiPage/player/Player';
import SearchBar from '@/components/multiPage/SearchBar';
import { albums, getAlbumTracks } from '@/data/catalog';
import { coverAssets } from '@/data/coverAssets';
import { Styles } from '@/styles/styles';

const albumsWithTracks = albums.map((album) => ({
  album,
  tracks: getAlbumTracks(album),
}));

export default function Albums() {
  const [searchQuery, setSearchQuery] = useState('');
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAlbums = albumsWithTracks.filter(({ album, tracks }) => {
    if (!normalizedQuery) return true;

    return (
      album.frontendName.toLowerCase().includes(normalizedQuery) ||
      tracks.some((track) => track.trackName.toLowerCase().includes(normalizedQuery))
    );
  });

  return (
    <ScrollView
      style={Styles.screen}
      contentContainerStyle={Styles.content}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
    >
      <PageHeader title="Albums" subtitle="Explore the albums and their tracklists" />
      <SearchBar
        accessibilityLabel="Search albums or tracks"
        onChangeText={setSearchQuery}
        placeholder="Search albums or tracks"
        value={searchQuery}
      />
      <Text style={Styles.searchCount}>
        {normalizedQuery
          ? `${filteredAlbums.length} of ${albums.length} albums`
          : `${albums.length} albums · Search album and track names`}
      </Text>
      {filteredAlbums.length === 0 && (
        <View style={Styles.emptyState}>
          <Text style={Styles.emptyStateTitle}>No albums found</Text>
          <Text style={Styles.emptyStateBody}>Try another album or track name.</Text>
        </View>
      )}
      {filteredAlbums.map(({ album, tracks }) => {
        const artwork = coverAssets[`albumCovers/${album.image}`];

        return (
          <View key={album.frontendName} style={Styles.albumCard}>
            <View style={Styles.albumHeading}>
              <Image source={artwork} style={Styles.albumCover} />
              <View style={Styles.albumDetails}>
                <Text style={Styles.sectionTitle}>{album.frontendName}</Text>
                <Text style={Styles.mutedText}>Released {album.releaseDate}</Text>
                <Text style={Styles.mutedText}>
                  {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
                </Text>
              </View>
              <View style={Styles.albumNumber}>
                <Text style={Styles.albumNumberText}>{String(tracks.length).padStart(2, '0')}</Text>
              </View>
            </View>
            <Player
              id={`album:${album.frontendName}`}
              tracks={tracks}
              allowShuffle
              compact
            />
          </View>
        );
      })}
    </ScrollView>
  );
}

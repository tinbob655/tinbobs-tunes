import { FlatList, Text, View } from 'react-native';
import { useState } from 'react';

import PageHeader from '@/components/multiPage/PageHeader';
import Player from '@/components/multiPage/player/Player';
import SearchBar from '@/components/multiPage/SearchBar';
import { getSingleTrack, singles } from '@/data/catalog';
import { Styles } from '@/styles/styles';

const singlesWithTracks = singles.map((single) => ({
  ...single,
  track: getSingleTrack(single),
}));

export default function Singles() {
  const [searchQuery, setSearchQuery] = useState('');
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSingles = singlesWithTracks.filter((single) =>
    single.frontendName.toLowerCase().includes(normalizedQuery),
  );

  return (
    <FlatList
      style={Styles.screen}
      contentContainerStyle={Styles.content}
      data={filteredSingles}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      keyExtractor={(single) => single.fileName}
      ListHeaderComponent={
        <View>
          <PageHeader title="Singles" subtitle="One-off tracks and monthly releases" />
          <SearchBar
            accessibilityLabel="Search singles by name"
            onChangeText={setSearchQuery}
            placeholder="Search singles"
            value={searchQuery}
          />
          <Text style={Styles.mutedText}>
            {normalizedQuery
              ? `${filteredSingles.length} of ${singles.length} singles`
              : `${singles.length} singles · Search by track name`}
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={Styles.emptyState}>
          <Text style={Styles.emptyStateTitle}>No singles found</Text>
          <Text style={Styles.emptyStateBody}>Try a different track name.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={Styles.singleRow}>
          <Player id={`single:${item.fileName}`} tracks={[item.track]} compact />
        </View>
      )}
    />
  );
}
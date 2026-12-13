import { useState } from 'react';
import { ScrollView, Text, TextInput, Pressable, View } from 'react-native';

import PageHeader from '@/components/multiPage/PageHeader';
import SinglePlaylist from '@/components/pages/playlists/SinglePlaylist';
import { useAudioPlayback } from '@/context/audioContext';
import { usePlaylist } from '@/context/playlistContext';
import { Styles } from '@/styles/styles';

export default function Playlists() {
  const { playlists, isLoaded, storageError, createPlaylist, deletePlaylist } = usePlaylist();
  const playback = useAudioPlayback();
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitPlaylist = () => {
    const name = newPlaylistName.trim();
    if (!name) {
      setErrorMessage('Enter a playlist name.');
      return;
    }
    if (name.length > 20) {
      setErrorMessage('Playlist names can be up to 20 characters.');
      return;
    }

    try {
      createPlaylist(name);
      setNewPlaylistName('');
      setErrorMessage(null);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : 'Playlist could not be created.');
    }
  };

  const removePlaylist = (name: string) => {
    if (playback.activePlayerId === `playlist:${name}`) {
      playback.syncQueue(`playlist:${name}`, []);
    }
    deletePlaylist(name);
  };

  return (
    <ScrollView style={Styles.screen} contentContainerStyle={Styles.content}>
      <PageHeader title="Playlists" subtitle="View, create and modify your playlists" />
      {storageError && <Text style={Styles.errorText}>{storageError}</Text>}

      {isLoaded && playlists.length > 0 && (
        <View style={Styles.section}>
          <Text style={Styles.sectionTitle}>Your playlists</Text>
          <Text style={Styles.bodyText}>
            Your personal collections, saved on this device.
          </Text>
          {playlists.map((playlist) => (
            <SinglePlaylist
              key={playlist.name}
              playlist={playlist}
              onDelete={() => removePlaylist(playlist.name)}
            />
          ))}
        </View>
      )}
      {isLoaded && playlists.length === 0 && (
        <View style={Styles.section}>
          <Text style={Styles.sectionTitle}>Start your first playlist</Text>
          <Text style={Styles.bodyText}>
            Give a collection a name, then add tracks while browsing albums and singles.
          </Text>
        </View>
      )}
      {!isLoaded && <Text style={Styles.loadingText}>Loading playlists…</Text>}

      <View style={Styles.section}>
        <Text style={Styles.sectionTitle}>Create a playlist</Text>
        <Text style={Styles.bodyText}>Create a collection for your favourite tracks.</Text>
        <Text style={Styles.mutedText}>Give your new playlist a name:</Text>
        <TextInput
          accessibilityLabel="Playlist name"
          autoCapitalize="sentences"
          editable={isLoaded}
          maxLength={20}
          onChangeText={setNewPlaylistName}
          onSubmitEditing={submitPlaylist}
          placeholder="Playlist name..."
          placeholderTextColor="#8a8a8a"
          returnKeyType="done"
          style={Styles.textInput}
          value={newPlaylistName}
        />
        {errorMessage && <Text style={Styles.errorText}>{errorMessage}</Text>}
        <Pressable
          accessibilityRole="button"
          disabled={!isLoaded}
          onPress={submitPlaylist}
          style={[Styles.primaryButton, !isLoaded && Styles.disabledButton]}
        >
          <Text style={Styles.primaryButtonText}>Create playlist</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
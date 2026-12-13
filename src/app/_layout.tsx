import { DarkTheme, Tabs, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AudioProvider } from '@/context/audioContext';
import { PlaylistProvider } from '@/context/playlistContext';
import { Colors } from '@/styles/styles';

export default function TabLayout() {
  return (
    <ThemeProvider value={DarkTheme}>
      <SafeAreaProvider>
        <SafeAreaView edges={['top']} style={{ backgroundColor: Colors.background, flex: 1 }}>
          <AudioProvider>
            <PlaylistProvider>
              <StatusBar style="light" />
              <Tabs
                screenOptions={{
                  headerShown: false,
                  tabBarActiveTintColor: Colors.primary,
                  tabBarInactiveTintColor: Colors.muted,
                  tabBarStyle: {
                    borderTopWidth: 1,
                    backgroundColor: Colors.surface,
                    borderTopColor: Colors.border,
                    height: 66,
                  },
                  tabBarLabelStyle: {
                    fontSize: 10,
                    fontWeight: '700',
                    marginBottom: 6,
                  },
                  tabBarIconStyle: { marginTop: 5 },
                }}
              >
                <Tabs.Screen
                  name="index"
                  options={{
                    title: 'Home',
                    tabBarIcon: ({ color }) => (
                      <SymbolView
                        name={{ ios: 'house.fill', android: 'home', web: 'home' }}
                        size={21}
                        tintColor={color}
                      />
                    ),
                  }}
                />
                <Tabs.Screen
                  name="albums"
                  options={{
                    title: 'Albums',
                    tabBarIcon: ({ color }) => (
                      <SymbolView
                        name={{
                          ios: 'square.stack.fill',
                          android: 'library_music',
                          web: 'library_music',
                        }}
                        size={21}
                        tintColor={color}
                      />
                    ),
                  }}
                />
                <Tabs.Screen
                  name="singles"
                  options={{
                    title: 'Singles',
                    tabBarIcon: ({ color }) => (
                      <SymbolView
                        name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
                        size={21}
                        tintColor={color}
                      />
                    ),
                  }}
                />
                <Tabs.Screen
                  name="playlists"
                  options={{
                    title: 'Playlists',
                    tabBarIcon: ({ color }) => (
                      <SymbolView
                        name={{
                          ios: 'music.note.list',
                          android: 'queue_music',
                          web: 'queue_music',
                        }}
                        size={21}
                        tintColor={color}
                      />
                    ),
                  }}
                />
              </Tabs>
            </PlaylistProvider>
          </AudioProvider>
        </SafeAreaView>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

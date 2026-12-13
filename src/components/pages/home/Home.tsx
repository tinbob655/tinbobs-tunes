import { Link, useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useState } from 'react';

import { albums, getAlbumTracks, singles } from '@/data/catalog';
import { coverAssets } from '@/data/coverAssets';
import { Styles } from '@/styles/styles';

const destinations = [
  {
    title: 'Albums',
    body: 'Full-length collections, from calming instrumentals to swashbuckling adventures.',
    route: '/albums',
    icon: '▤',
  },
  {
    title: 'Singles',
    body: "One-off tracks and monthly releases, including 8-Bit Havin' A Fit and Silicon Dreams.",
    route: '/singles',
    icon: '♫',
  },
  {
    title: 'Your Playlists',
    body: 'Build your own collection and bring your favourite songs together.',
    route: '/playlists',
    icon: '☷',
  },
] as const;

export default function Home() {
  const router = useRouter();
  const [storyExpanded, setStoryExpanded] = useState(false);
  const featuredAlbum = albums[0];
  const totalTracks = albums.reduce((total, album) => total + album.tracks.length, singles.length);

  return (
    <ScrollView style={Styles.screen} contentContainerStyle={Styles.content}>
      <View style={Styles.homeHero}>
        <View style={Styles.heroOrb} />
        <View style={Styles.homeBrandRow}>
          <Image
            accessibilityLabel="Tinbob's Tunes logo"
            source={require('../../../../assets/images/logo.png')}
            style={Styles.homeBrandLogo}
          />
          <View>
            <Text style={Styles.homeBrandName}>TINBOB&apos;S TUNES</Text>
            <Text style={Styles.homeBrandSub}>Independent music, made with heart</Text>
          </View>
        </View>
        <Text style={Styles.eyebrow}>WELCOME TO THE MUSIC LIBRARY</Text>
        <Text style={Styles.heroTitle}>Made by Tinbob. Made to be heard.</Text>
        <Text style={Styles.heroCopy}>
          A growing collection of albums and singles, ready to soundtrack wherever the day takes
          you.
        </Text>
        <View style={Styles.homeStats}>
          <View style={Styles.homeStat}>
            <Text style={Styles.homeStatValue}>{albums.length}</Text>
            <Text style={Styles.homeStatLabel}>Albums</Text>
          </View>
          <View style={Styles.homeStat}>
            <Text style={Styles.homeStatValue}>{singles.length}</Text>
            <Text style={Styles.homeStatLabel}>Singles</Text>
          </View>
          <View style={Styles.homeStat}>
            <Text style={Styles.homeStatValue}>{totalTracks}</Text>
            <Text style={Styles.homeStatLabel}>Tracks</Text>
          </View>
        </View>
      </View>

      {featuredAlbum && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Explore featured album ${featuredAlbum.frontendName}`}
          onPress={() => router.push('/albums')}
          style={Styles.featuredCard}
        >
          <Image
            source={coverAssets[`albumCovers/${featuredAlbum.image}`]}
            style={Styles.featuredImage}
          />
          <View style={Styles.featuredDetails}>
            <Text style={Styles.featuredTag}>FEATURED RELEASE</Text>
            <Text numberOfLines={1} style={Styles.featuredTitle}>
              {featuredAlbum.frontendName}
            </Text>
            <Text style={Styles.featuredMeta}>
              {featuredAlbum.releaseDate} · {getAlbumTracks(featuredAlbum).length} tracks
            </Text>
            <View style={Styles.featuredButton}>
              <Text style={Styles.featuredButtonText}>Listen now  ›</Text>
            </View>
          </View>
        </Pressable>
      )}

      <View style={Styles.homeSectionHeader}>
        <Text style={Styles.eyebrow}>FIND YOUR NEXT FAVOURITE</Text>
        <Text style={Styles.homeSectionTitle}>Explore the collection</Text>
      </View>
      {destinations.map((destination) => (
        <Pressable
          key={destination.title}
          accessibilityRole="button"
          onPress={() => router.push(destination.route)}
          style={Styles.navigationCard}
        >
          <View style={Styles.navigationIcon}>
            <Text style={Styles.navigationIconText}>{destination.icon}</Text>
          </View>
          <View style={Styles.navigationDetails}>
            <Text style={Styles.navigationTitle}>{destination.title}</Text>
            <Text style={Styles.navigationDescription}>{destination.body}</Text>
          </View>
          <Text style={Styles.navigationArrow}>›</Text>
        </Pressable>
      ))}

      <View style={Styles.storyCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={storyExpanded ? 'Hide the story' : 'Read the story'}
          onPress={() => setStoryExpanded((expanded) => !expanded)}
          style={Styles.storyToggle}
        >
          <View>
            <Text style={Styles.eyebrow}>A LITTLE BACKSTORY</Text>
            <Text style={Styles.storyTitle}>The story behind the tunes</Text>
          </View>
          <Text style={Styles.navigationArrow}>{storyExpanded ? '−' : '+'}</Text>
        </Pressable>
        {storyExpanded && (
          <Text style={Styles.storyText}>
            I started making music in October of 2022 with the launch of my first album: Weasel
            Poppers, released onto Spotify. This was shortly followed by Scare-E Tunes in November
            of 2022. I kept working on albums and singles, then decided to release a single every
            Monday. That lasted for just over a year before I rolled things back to one release each
            month so I could focus on quality.
            {'\n\n'}
            I peaked at 2,437 monthly listeners on Spotify. After a payment was declined, my entire
            catalogue was deleted along with all my listeners. I wanted to get my music out there
            again, but did not want to go through streaming services again, so I created this app
            for the few who can find it.
            {'\n\n'}Enjoy your listening!
          </Text>
        )}
      </View>

      <View style={Styles.footer}>
        <Text style={Styles.footerText}>
          App brought to you by{' '}
          <Link href="https://github.com/tinbob655" style={Styles.footerLink}>
            Tinbob655
          </Link>
        </Text>
        <Image
          accessibilityLabel="NewRinaldi logo"
          source={require('../../../../assets/images/logo.png')}
          style={Styles.footerLogo}
        />
      </View>
    </ScrollView>
  );
}

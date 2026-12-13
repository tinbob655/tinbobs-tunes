import albumsData from '../../assets/albumsData.json';
import singlesData from '../../assets/singlesData.json';
import type { Album, Single, Track } from '@/data/models';

export const albums: Album[] = albumsData.map(mapAlbum).sort(
  (first, second) => parseDate(second.releaseDate) - parseDate(first.releaseDate),
);

export const singles: Single[] = [...singlesData].sort(
  (first, second) => parseDate(second.releaseDate) - parseDate(first.releaseDate),
);

export function getAlbumTracks(album: Album): Track[] {
  const albumFolder = album.image.replace(/\.jpg$/i, '');

  return album.tracks.map(([fileName, trackName]) => ({
    fileName: `albums/${albumFolder}/${normalizeAudioExtension(fileName)}`,
    trackName,
    artwork: `albumCovers/${album.image}`,
  }));
}

export function getSingleTrack(single: Single): Track {
  return {
    fileName: `singles/${normalizeAudioExtension(single.fileName)}`,
    trackName: single.frontendName,
    artwork: `singlesCovers/${single.fileName.replace(/\.[^.]+$/, '.jpg')}`,
  };
}

function parseDate(value: string): number {
  const [day, month, rawYear] = value.split('/').map(Number);
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;
  return new Date(year, month - 1, day).getTime();
}

function normalizeAudioExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, (extension) => extension.toLowerCase());
}

function mapAlbum(album: (typeof albumsData)[number]): Album {
  return {
    ...album,
    tracks: album.tracks.map(
      ([fileName, trackName]): [string, string] => [fileName, trackName],
    ),
  };
}

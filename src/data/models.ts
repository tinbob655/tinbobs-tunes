export interface Track {
  fileName: string;
  trackName: string;
  artwork: string;
}

export interface Playlist {
  name: string;
  tracks: Track[];
}

export interface Album {
  frontendName: string;
  releaseDate: string;
  image: string;
  tracks: [string, string][];
}

export interface Single {
  frontendName: string;
  fileName: string;
  releaseDate: string;
}

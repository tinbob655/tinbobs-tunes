# Tinbob's Tunes

Tinbob's Tunes is a React Native app built with Expo. It includes the original album and single
catalogues, native audio playback, background media controls, and locally saved playlists.

## Run the app

```bash
npm install
npx expo start
```

Use the Expo development build or Android Studio to run the Android app. For a native Android
build, run:

```bash
npx expo run:android
```

## Music and artwork

Audio and cover assets from the original project are stored under `assets/audio` and
`assets/images`. The Android export includes approximately 2.2 GB of media, so distributing it may
exceed app-store or package-size limits. This port keeps the music local because the original
project did not provide a hosted media URL; distribution at a smaller size would require remote
hosting or Android asset delivery. Playlist data is stored on the device with AsyncStorage.

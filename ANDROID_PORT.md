# Daggerfall Ultimate - Android port

A thin offline WebView shell (`android/`) around the web build. The game
already has its own configurable on-screen touch controls, so the shell
only adds: fullscreen/immersive mode, notch handling, landscape lock,
a file picker for your ARENA2 .zip, Back = Escape, and a stable origin
so saves persist.

## Build (recommended: GitHub Actions, driven from Termux)
1. Fork the repo on GitHub, clone YOUR fork in Termux.
2. Copy this kit's `android/` folder and `.github/` folder into the repo root.
3. In package.json check that `npm run build` produces `dist/` with
   `dist/play/index.html`. If not, edit .github/workflows/android.yml.
4. `git add . && git commit -m "Android shell" && git push`
5. GitHub -> Actions -> "Android APK" -> Run workflow.
6. Download the artifact, unzip, install the .apk (allow "unknown sources").

## Build from the packed release instead
Unpack straight into the app, then build with Android Studio or Gradle:
    node extract-dff.js manifest.json.gz game.pack android/app/src/main/assets/www
    cd android && gradle assembleDebug
(Needs the Android SDK, which is impractical inside Termux.)

## First run
- The game needs your own Daggerfall ARENA2 data. Zip the ARENA2 folder on
  your phone and pick the .zip when the game asks. (Folder picking is not
  possible in Android WebView.)
- Back button = Escape. Leave the app with the Home gesture.
- No INTERNET permission: fully offline. Add it in AndroidManifest.xml if
  you want online features.

## Not tested
This kit was written without an Android SDK available, so it has not been
compiled or run. Expect to fix small things on the first build.

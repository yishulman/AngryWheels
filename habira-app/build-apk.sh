#!/bin/zsh
# Builds habira-rush.apk locally. Needs: JDK 21 (brew openjdk@21) and the Android SDK
# (brew cask android-commandlinetools + platform 36 / build-tools 36), with network access that Java trusts.
set -e
cd "$(dirname "$0")"
export JAVA_HOME=${JAVA_HOME:-/opt/homebrew/opt/openjdk@21}
export ANDROID_HOME=${ANDROID_HOME:-/opt/homebrew/share/android-commandlinetools}
export PATH="$JAVA_HOME/bin:$PATH"
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
npm run sync
node make-icons.js
(cd android && ./gradlew assembleDebug)
cp android/app/build/outputs/apk/debug/app-debug.apk ../habira-rush.apk
echo "APK ready: $(cd .. && pwd)/habira-rush.apk"

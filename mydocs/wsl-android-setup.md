# WSL Android Setup Guide

## What I Fixed

### 1. Fixed `android/gradle.properties`
I changed JDK path from Windows format to Linux format:
```properties
org.gradle.java.home=/usr/lib/jvm/java-21-openjdk-amd64
```

### 2. Upgraded Java
Installed Java 21 (project required it, previously had Java 17):
```bash
sudo apt update
sudo apt install openjdk-21-jdk
```

### 3. Fixed `android/local.properties`
Changed SDK path to WSL mount format:
```properties
sdk.dir=/mnt/c/Users/nikod/AppData/Local/Android/Sdk
```

### 4. Set up adb alias
I created alias to use Windows adb from WSL:
```bash
alias adb='/mnt/c/Users/nikod/AppData/Local/Android/Sdk/platform-tools/adb.exe'
```

To make it permanent, add to `~/.bashrc`:
```bash
echo "alias adb='/mnt/c/Users/nikod/AppData/Local/Android/Sdk/platform-tools/adb.exe'" >> ~/.bashrc
source ~/.bashrc
```

### 5. Added adb path to gradle.properties
```properties
android.adbExecutable=/mnt/c/Users/nikod/AppData/Local/Android/Sdk/platform-tools/adb.exe
```

## Current Status

✅ `./gradlew build` works in WSL  
⚠️ Android Studio has JDK path conflicts  
❌ `./gradlew installDebug` fails (Gradle can't execute Windows adb from WSL)

## Recommended Workflow

### Build from WSL
```bash
cd ~/golet/android
./gradlew assembleDebug
```

### Install to Emulator
```bash
adb install app/build/outputs/apk/debug/app-debug.apk
```

### Or Use Android Studio
Just click the green Run button in Android Studio (Windows) - easiest option.

## Known Issues

- WSL + Windows Android Studio has path translation issues
- Gradle can't directly execute Windows `.exe` files from WSL
- Android Studio's Gradle JDK setting needs manual configuration to point to Java 21

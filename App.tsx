import 'react-native-reanimated';
import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ImagePickerOptions } from './src/components/ImagePickerOptions';
import { ObfuscationCanvas } from './src/components/ObfuscationCanvas';
import { resizeImageIfNecessary } from './src/services/ImageProcessor';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageFormat } from '@shopify/react-native-skia';
import * as ImageManipulator from 'expo-image-manipulator';
// @ts-ignore
import piexif from 'piexifjs';

export default function App() {
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [shouldSaveLocally, setShouldSaveLocally] = useState<boolean>(true);
  const [originalExif, setOriginalExif] = useState<string | null>(null);

  // Load user preference on startup
  useEffect(() => {
    AsyncStorage.getItem('shouldSaveLocally').then(val => {
      if (val !== null) setShouldSaveLocally(val === 'true');
    });
  }, []);

  const toggleSaveFilter = async (val: boolean) => {
    setShouldSaveLocally(val);
    await AsyncStorage.setItem('shouldSaveLocally', val ? 'true' : 'false');
  };

  const handleImageSelected = async (uri: string, exif?: any) => {
    setIsProcessing(true);
    try {
      let newExifData = null;
      try {
        if (exif) {
          console.log("ImagePicker EXIF keys:", Object.keys(exif));

          const newExifObj: any = {
            "0th": {},
            "Exif": {},
            "GPS": {},
            "Interop": {},
            "1st": {},
            "thumbnail": null
          };

          let dateTime = exif.DateTimeOriginal ?? exif.DateTime ?? exif['{Exif}']?.DateTimeOriginal ?? exif['{TIFF}']?.DateTime;
          if (dateTime && typeof dateTime === 'string') {
            // Ensure EXIF standard format: YYYY:MM:DD HH:MM:SS
            // Replace dashes or slashes with colons in the date part
            const [datePart, timePart] = dateTime.split(/[\sT]/);
            if (datePart && timePart) {
              const sanitizedDate = datePart.replace(/[-/]/g, ':');
              dateTime = `${sanitizedDate} ${timePart}`;
            } else {
              dateTime = dateTime.replace(/[-/]/g, ':');
            }

            newExifObj["Exif"][piexif.ExifIFD.DateTimeOriginal] = dateTime;
            newExifObj["0th"][piexif.ImageIFD.DateTime] = dateTime;

            // GPS Date/Time Support
            try {
              const parts = dateTime.split(' ');
              if (parts.length === 2) {
                newExifObj["GPS"][piexif.GPSIFD.GPSDateStamp] = parts[0]; // YYYY:MM:DD

                const hms = parts[1].split(':').map((val: string) => parseInt(val, 10));
                if (hms.length >= 3) {
                  newExifObj["GPS"][piexif.GPSIFD.GPSTimeStamp] = [
                    [hms[0], 1],
                    [hms[1], 1],
                    [hms[2], 1]
                  ];
                }
              }
            } catch (gpsError) {
              console.log("Failed to parse GPS DateTime", gpsError);
            }
          }

          const lat = exif.GPSLatitude ?? exif['{GPS}']?.Latitude;
          const lon = exif.GPSLongitude ?? exif['{GPS}']?.Longitude;
          const alt = exif.GPSAltitude ?? exif['{GPS}']?.Altitude;

          if (lat !== undefined && lon !== undefined) {
            const absLat = Math.abs(lat);
            const latRef = exif.GPSLatitudeRef ?? exif['{GPS}']?.LatitudeRef ?? (lat >= 0 ? "N" : "S");
            const absLon = Math.abs(lon);
            const lonRef = exif.GPSLongitudeRef ?? exif['{GPS}']?.LongitudeRef ?? (lon >= 0 ? "E" : "W");

            const degToRational = (deg: number) => {
              const d = Math.floor(deg);
              const minFloat = (deg - d) * 60;
              const m = Math.floor(minFloat);
              const secFloat = (minFloat - m) * 60;
              const s = Math.round(secFloat * 10000); // Scale up to integer
              return [[d, 1], [m, 1], [s, 10000]];
            };

            newExifObj["GPS"][piexif.GPSIFD.GPSLatitudeRef] = String(latRef)[0].toUpperCase();
            newExifObj["GPS"][piexif.GPSIFD.GPSLatitude] = degToRational(absLat);
            newExifObj["GPS"][piexif.GPSIFD.GPSLongitudeRef] = String(lonRef)[0].toUpperCase();
            newExifObj["GPS"][piexif.GPSIFD.GPSLongitude] = degToRational(absLon);
            newExifObj["GPS"][piexif.GPSIFD.GPSVersionID] = [2, 2, 0, 0]; // Required by EXIF spec
          }

          if (alt !== undefined) {
            newExifObj["GPS"][piexif.GPSIFD.GPSAltitude] = [Math.round(Math.abs(alt) * 100), 100];
            newExifObj["GPS"][piexif.GPSIFD.GPSAltitudeRef] = alt >= 0 ? 0 : 1;
          }

          // Required: We need at least an ExifIFD structure to have a valid EXIF.
          // Fallback date if none could be extracted
          if (!newExifObj["Exif"][piexif.ExifIFD.DateTimeOriginal]) {
            console.log("No valid DateTime could be parsed, falling back to current date.");
            const now = new Date();
            const pad = (n: number) => n.toString().padStart(2, '0');
            const fallbackDate = `${now.getFullYear()}:${pad(now.getMonth() + 1)}:${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
            newExifObj["Exif"][piexif.ExifIFD.DateTimeOriginal] = fallbackDate;
            newExifObj["0th"][piexif.ImageIFD.DateTime] = fallbackDate;
          }

          newExifData = piexif.dump(newExifObj);
        }
      } catch (e) {
        console.log("Failed to build EXIF", e);
        newExifData = null; // fallback to null on error
      }
      console.log("Extracted EXIF:", !!newExifData);
      setOriginalExif(newExifData);

      const resizedUri = await resizeImageIfNecessary(uri);
      setSelectedImageUri(resizedUri);
    } catch (e) {
      Alert.alert("Errore", "Impossibile elaborare l'immagine sceltà.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleError = (errorMsg: string) => {
    Alert.alert("Errore", errorMsg);
  };

  const cancelEditing = () => {
    setSelectedImageUri(null);
    setOriginalExif(null);
  };

  const saveAndShareImage = async (skiaImageSnapshot: any) => {
    try {
      // 1. Convert snapshot to raw base64 (could be PNG depending on Skia bindings)
      let base64Data = skiaImageSnapshot.encodeToBase64(3, 100);

      const fs = FileSystem as any;
      const tempPngPath = `${fs.cacheDirectory}temp_canvas_${Date.now()}.png`;

      await fs.writeAsStringAsync(tempPngPath, base64Data, {
        encoding: 'base64',
      });

      // 2. Guaranteed conversion to JPEG
      const manipResult = await ImageManipulator.manipulateAsync(
        tempPngPath,
        [],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );

      let finalBase64 = manipResult.base64 || "";

      // 3. Inject EXIF if we have it
      if (originalExif) {
        try {
          const dataUriPrefix = "data:image/jpeg;base64,";
          const newDataUri = piexif.insert(originalExif, dataUriPrefix + finalBase64);
          finalBase64 = newDataUri.replace(dataUriPrefix, "");

          // Verify
          try {
            const verData = piexif.load(dataUriPrefix + finalBase64);
            console.log("Verified Extracted Date:", verData.Exif[piexif.ExifIFD.DateTimeOriginal]);
            console.log("Verified Extracted GPS:", verData.GPS[piexif.GPSIFD.GPSLatitude]);
          } catch (ve) {
            console.log("Verification failed", ve);
          }

          console.log("EXIF successfully injected into finalBase64");
        } catch (e: any) {
          console.error("Failed to inject EXIF, falling back to original image", e);
          Alert.alert("Attenzione", "Si è verificato un errore nell'inserimento della data e posizione originale: " + e.message);
        }
      }

      // 4. Save it to a temporary file
      const tempFilePath = `${fs.cacheDirectory}obfuscated_final_${Date.now()}.jpg`;

      try {
        await fs.writeAsStringAsync(tempFilePath, finalBase64, {
          encoding: 'base64',
        });
      } catch (e) {
        console.error("Failed to write temp file", e);
        throw new Error("Errore durante la scrittura del file temporaneo.");
      }

      // 3. Optional: Ask for Media Library permissions to save it locally
      let savedToGallery = false;
      if (shouldSaveLocally) {
        const { status } = await MediaLibrary.requestPermissionsAsync();

        if (status === 'granted') {
          try {
            await MediaLibrary.saveToLibraryAsync(tempFilePath);
            savedToGallery = true;
          } catch (e: any) {
            console.error("Failed to save to gallery:", e);
            Alert.alert("Errore", "Impossibile salvare in galleria o album: " + e.message);
          }
        } else {
          Alert.alert("Attenzione", "Permesso negato per il salvataggio in galleria.");
        }
      }

      // 4. Share the image using native sharing drawer
      const isSharingAvailable = await Sharing.isAvailableAsync();
      if (isSharingAvailable) {
        await Sharing.shareAsync(tempFilePath, {
          mimeType: 'image/jpeg',
          dialogTitle: 'Condividi immagine protetta',
          UTI: 'public.jpeg' // iOS
        });
      } else {
        Alert.alert("Info", "La condivisione non è supportata su questo dispositivo.");
      }

      if (savedToGallery) {
        Alert.alert("Successo!", "Immagine salvata nel rullino e condivisa correttamente.\n\n" +
          "Nota: le versioni recenti di Android e iOS potrebbero nascondere posizione e data modificando il file quando salvato in galleria. Prova a inoltrare tramite 'Condividi' per mantenere i metadati originari al 100%.");
      }

    } catch (e: any) {
      console.error(e);
      Alert.alert("Errore", e.message || "Errore durante il salvataggio o la condivisione dell'immagine.");
    }
  };

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaView style={styles.container}>
          <StatusBar style="auto" />

          {isProcessing && (
            <View style={styles.loadingOverlay}>
              <Text style={styles.loadingText}>Elaborazione immagine...</Text>
            </View>
          )}

          {!selectedImageUri ? (
            <View style={styles.pickerContainer}>
              <ImagePickerOptions
                onImageSelected={handleImageSelected}
                onError={handleError}
              />
            </View>
          ) : (
            <ObfuscationCanvas
              imageUri={selectedImageUri}
              shouldSaveLocally={shouldSaveLocally}
              onToggleSave={toggleSaveFilter}
              onSave={saveAndShareImage}
              onCancel={cancelEditing}
            />
          )}
        </SafeAreaView>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  pickerContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  }
});

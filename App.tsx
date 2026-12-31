import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import * as ImagePicker from 'expo-image-picker';
import { Canvas, useImage } from '@shopify/react-native-skia';
import {
  Checkerboard,
  PixelatedImage,
  rowsForColumns,
  type CircleBackground,
  type PixelShape,
} from './src/PixelatedImage';
import { renderPixelatedPng, saveToPhotos, shareFile } from './src/exportImage';

const MIN_COLUMNS = 4;
const MAX_COLUMNS = 256;
const PRESETS = [16, 32, 50, 100, 200];
const H_PADDING = 16;
const SHAPES: { value: PixelShape; label: string }[] = [
  { value: 'square', label: '■  Squares' },
  { value: 'circle', label: '●  Circles' },
];
const BACKGROUNDS: { value: CircleBackground; label: string }[] = [
  { value: 'black', label: 'Black' },
  { value: 'white', label: 'White' },
  { value: 'transparent', label: 'Transparent' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <PixelScreen />
    </SafeAreaProvider>
  );
}

function PixelScreen() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [uri, setUri] = useState<string | null>(null);
  const [columns, setColumns] = useState(50);
  const [shape, setShape] = useState<PixelShape>('square');
  const [background, setBackground] = useState<CircleBackground>('black');
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);

  const image = useImage(uri, (err) => Alert.alert('Could not load image', err.message));

  const imageWidth = image?.width() ?? 1;
  const imageHeight = image?.height() ?? 1;
  const maxColumns = Math.max(MIN_COLUMNS, Math.min(MAX_COLUMNS, imageWidth));
  const cols = Math.min(columns, maxColumns);
  const rows = rowsForColumns(cols, imageWidth, imageHeight);

  // Fit the canvas to the screen while preserving the photo's aspect ratio.
  const canvasSize = useMemo(() => {
    const maxW = windowWidth - H_PADDING * 2;
    const maxH = windowHeight * 0.55;
    const scale = Math.min(maxW / imageWidth, maxH / imageHeight);
    return { width: Math.floor(imageWidth * scale), height: Math.floor(imageHeight * scale) };
  }, [windowWidth, windowHeight, imageWidth, imageHeight]);

  const pick = useCallback(async (source: 'camera' | 'library') => {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', `Please allow access to your ${source} in Settings.`);
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled && result.assets[0]) {
      setUri(result.assets[0].uri);
    }
  }, []);

  const exportImage = useCallback(
    async (action: 'save' | 'share') => {
      if (!image) return;
      setBusy(true);
      try {
        const file = await renderPixelatedPng(image, cols, rows, shape, background);
        if (action === 'save') {
          await saveToPhotos(file);
          Alert.alert('Saved', 'The pixelated image was saved to your photos.');
        } else {
          await shareFile(file);
        }
      } catch (e) {
        Alert.alert('Something went wrong', e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [image, cols, rows, shape, background],
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Picture to Pixel</Text>

        {!uri ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Take a photo or pick one from your library to pixelate it.</Text>
          </View>
        ) : !image ? (
          <View style={[styles.empty, { height: canvasSize.height }]}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : (
          <>
            <Pressable
              onPressIn={() => setShowOriginal(true)}
              onPressOut={() => setShowOriginal(false)}
              accessibilityLabel="Pixelated image. Press and hold to show the original."
            >
              <Canvas style={canvasSize}>
                {shape === 'circle' && background === 'transparent' && !showOriginal && (
                  <Checkerboard />
                )}
                <PixelatedImage
                  image={image}
                  width={canvasSize.width}
                  height={canvasSize.height}
                  columns={cols}
                  rows={rows}
                  shape={shape}
                  background={background}
                  showOriginal={showOriginal}
                />
              </Canvas>
            </Pressable>
            <Text style={styles.hint}>Press and hold the image to compare with the original</Text>

            <View style={styles.controls}>
              <Segmented options={SHAPES} value={shape} onChange={setShape} />
              {shape === 'circle' && (
                <>
                  <Text style={styles.sectionLabel}>Background</Text>
                  <Segmented options={BACKGROUNDS} value={background} onChange={setBackground} />
                </>
              )}
              <Text style={styles.label}>
                {cols} × {rows} {shape === 'circle' ? 'circles' : 'squares'}
              </Text>
              <Slider
                style={styles.slider}
                minimumValue={MIN_COLUMNS}
                maximumValue={maxColumns}
                step={1}
                value={cols}
                onValueChange={setColumns}
                minimumTrackTintColor="#7c5cff"
                maximumTrackTintColor="#555"
                thumbTintColor="#7c5cff"
              />
              <View style={styles.row}>
                <Text style={styles.small}>Bigger squares</Text>
                <Text style={styles.small}>Smaller squares</Text>
              </View>
              <View style={styles.presets}>
                {PRESETS.filter((p) => p <= maxColumns).map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setColumns(p)}
                    style={[styles.chip, p === cols && styles.chipActive]}
                  >
                    <Text style={styles.chipText}>{p}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.row}>
              <Button label="Save" onPress={() => exportImage('save')} disabled={busy} />
              <Button label="Share" onPress={() => exportImage('share')} disabled={busy} />
            </View>
            {busy && <ActivityIndicator style={styles.busy} color="#fff" />}
          </>
        )}

        <View style={styles.row}>
          <Button label="Take photo" onPress={() => pick('camera')} secondary={!!uri} />
          <Button label="Choose photo" onPress={() => pick('library')} secondary={!!uri} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup">
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => onChange(option.value)}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === option.value }}
          style={[styles.segment, value === option.value && styles.chipActive]}
        >
          <Text style={styles.chipText}>{option.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Button({
  label,
  onPress,
  disabled,
  secondary,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        (pressed || disabled) && styles.buttonPressed,
      ]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#121212' },
  container: { alignItems: 'center', paddingHorizontal: H_PADDING, paddingBottom: 32, gap: 12 },
  title: { color: '#fff', fontSize: 26, fontWeight: '700', marginVertical: 12 },
  empty: {
    width: '100%',
    minHeight: 240,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#444',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: { color: '#aaa', textAlign: 'center', fontSize: 16 },
  hint: { color: '#888', fontSize: 12 },
  controls: { width: '100%' },
  label: { color: '#fff', fontSize: 18, fontWeight: '600', textAlign: 'center' },
  slider: { width: '100%', height: 40 },
  small: { color: '#888', fontSize: 12 },
  sectionLabel: { color: '#888', fontSize: 12, marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', gap: 12 },
  presets: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: '#2a2a2a' },
  chipActive: { backgroundColor: '#7c5cff' },
  chipText: { color: '#fff', fontWeight: '600' },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    padding: 4,
    marginBottom: 12,
  },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 },
  button: {
    flex: 1,
    backgroundColor: '#7c5cff',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonSecondary: { backgroundColor: '#2a2a2a' },
  buttonPressed: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  busy: { marginTop: 4 },
});

import React from 'react';
import { drawAsImage, ImageFormat, type SkImage } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { PixelatedImage, type CircleBackground, type PixelShape } from './PixelatedImage';

const MAX_EXPORT_SIZE = 2048;

/**
 * Renders the pixelated image offscreen so every cell is an exact number of
 * pixels wide (crisp edges), and writes it as a PNG in the cache directory.
 */
export async function renderPixelatedPng(
  image: SkImage,
  columns: number,
  rows: number,
  shape: PixelShape,
  background: CircleBackground,
): Promise<File> {
  const cellPx = Math.max(1, Math.floor(MAX_EXPORT_SIZE / Math.max(columns, rows)));
  const width = columns * cellPx;
  const height = rows * cellPx;

  const output = await drawAsImage(
    <PixelatedImage
      image={image}
      width={width}
      height={height}
      columns={columns}
      rows={rows}
      shape={shape}
      background={background}
    />,
    { width, height },
  );
  if (!output) {
    throw new Error('Could not render the pixelated image.');
  }

  const file = new File(Paths.cache, `pixelated-${Date.now()}.png`);
  await file.write(output.encodeToBase64(ImageFormat.PNG, 100), { encoding: 'base64' });
  return file;
}

export async function saveToPhotos(file: File) {
  const permission = await MediaLibrary.requestPermissionsAsync(true);
  if (!permission.granted) {
    throw new Error('Permission to save photos was denied.');
  }
  await MediaLibrary.Asset.create(file.uri);
}

export async function shareFile(file: File) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(file.uri, { mimeType: 'image/png' });
}

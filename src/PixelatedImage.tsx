import React from 'react';
import { Fill, ImageShader, Shader, Skia, type SkImage } from '@shopify/react-native-skia';

// Each output pixel takes the average colour of its grid cell (4x4 samples),
// so every cell is drawn as one solid square.
const pixelateEffect = Skia.RuntimeEffect.Make(`
uniform shader image;
uniform float2 resolution;
uniform float2 cells;

half4 main(float2 xy) {
  float2 cellSize = resolution / cells;
  float2 origin = floor(xy / cellSize) * cellSize;
  half4 acc = half4(0.0);
  for (int i = 0; i < 4; i++) {
    for (int j = 0; j < 4; j++) {
      float2 p = origin + (float2(float(i), float(j)) + 0.5) * cellSize / 4.0;
      acc += image.eval(p);
    }
  }
  return acc / 16.0;
}
`)!;

export type PixelatedImageProps = {
  image: SkImage;
  width: number;
  height: number;
  columns: number;
  rows: number;
  /** When true the original image is drawn instead of the pixelated version. */
  showOriginal?: boolean;
};

/** Skia drawing content; render inside a <Canvas> or pass to drawAsImage. */
export function PixelatedImage({
  image,
  width,
  height,
  columns,
  rows,
  showOriginal = false,
}: PixelatedImageProps) {
  const imageShader = (
    <ImageShader image={image} fit="fill" x={0} y={0} width={width} height={height} />
  );

  if (showOriginal) {
    return <Fill>{imageShader}</Fill>;
  }

  return (
    <Fill>
      <Shader
        source={pixelateEffect}
        uniforms={{ resolution: [width, height], cells: [columns, rows] }}
      >
        {imageShader}
      </Shader>
    </Fill>
  );
}

/** Rows needed for (roughly) square cells, given the column count. */
export function rowsForColumns(columns: number, imageWidth: number, imageHeight: number) {
  return Math.max(1, Math.round((columns * imageHeight) / imageWidth));
}

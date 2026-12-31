import React from 'react';
import { Fill, ImageShader, Shader, Skia, type SkImage } from '@shopify/react-native-skia';

// Each output pixel takes the average colour of its grid cell (4x4 samples),
// so every cell is drawn as one solid square, or as a circle (with an
// anti-aliased edge) on the background colour.
const pixelateEffect = Skia.RuntimeEffect.Make(`
uniform shader image;
uniform float2 resolution;
uniform float2 cells;
uniform float circle;
uniform half4 background;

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
  half4 color = acc / 16.0;
  if (circle < 0.5) {
    return color;
  }
  float radius = min(cellSize.x, cellSize.y) * 0.5;
  float dist = length(xy - (origin + cellSize * 0.5));
  float coverage = clamp(radius - dist + 0.5, 0.0, 1.0);
  return mix(background, color, half(coverage));
}
`)!;

export type PixelShape = 'square' | 'circle';

/** What is shown between the circles. */
export type CircleBackground = 'black' | 'white' | 'transparent';

const BACKGROUND_COLORS: Record<CircleBackground, string> = {
  black: '#000000',
  white: '#ffffff',
  transparent: 'transparent',
};

export type PixelatedImageProps = {
  image: SkImage;
  width: number;
  height: number;
  columns: number;
  rows: number;
  shape?: PixelShape;
  background?: CircleBackground;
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
  shape = 'square',
  background = 'black',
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
        uniforms={{
          resolution: [width, height],
          cells: [columns, rows],
          circle: shape === 'circle' ? 1 : 0,
          background: Skia.Color(BACKGROUND_COLORS[background]),
        }}
      >
        {imageShader}
      </Shader>
    </Fill>
  );
}

const checkerboardEffect = Skia.RuntimeEffect.Make(`
uniform float size;

half4 main(float2 xy) {
  float2 cell = floor(xy / size);
  return mod(cell.x + cell.y, 2.0) < 1.0 ? half4(0.8, 0.8, 0.8, 1.0) : half4(1.0);
}
`)!;

/** Checkerboard to preview transparent areas. Only drawn on screen, never exported. */
export function Checkerboard({ size = 8 }: { size?: number }) {
  return (
    <Fill>
      <Shader source={checkerboardEffect} uniforms={{ size }} />
    </Fill>
  );
}

/** Rows needed for (roughly) square cells, given the column count. */
export function rowsForColumns(columns: number, imageWidth: number, imageHeight: number) {
  return Math.max(1, Math.round((columns * imageHeight) / imageWidth));
}

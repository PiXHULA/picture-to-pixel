# Picture to Pixel

An Expo / React Native app (iOS + Android) that pixelates a photo you take or pick from your library.

- Drag the slider (or tap a preset) to pick how many squares wide the picture is (4–256). Rows are
  calculated from the photo's aspect ratio so the squares stay square, e.g. `50 × 67`.
  The picture stays the same size, only the squares change.
- Choose whether the "pixels" are **squares** or **circles** with a **black**, **white** or **transparent** background behind the circles (transparent is previewed as a checkerboard and saved as a transparent PNG).
- Press and hold the image to compare it with the original.
- **Save** writes a crisp PNG (each square is a whole number of pixels, up to ~2048px) to your photos;
  **Share** opens the system share sheet.

Pixelation runs live on the GPU with a [Skia](https://shopify.github.io/react-native-skia/) runtime shader
(`src/PixelatedImage.tsx`), so every square shows the average colour of its area.

## Run

```sh
npm install
npx expo start
```

Scan the QR code with **Expo Go** (iOS/Android), or press `a` / `i` for an emulator/simulator.
For a standalone build use `npx expo run:android` / `npx expo run:ios` or EAS Build.



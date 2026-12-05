import * as T from "three";

export function surfaceTexture(
  surface: "stone" | "wood" | "metal" | "sandstone" | "plaster" | "paving",
) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  const pixels = context.createImageData(size, size);
  let seed = 239;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 4294967296;
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const cloud = Math.sin(u * 3 + Math.sin(v * 2)) * Math.sin(v * 3 - u);
      const shade =
        surface === "wood"
          ? 224 +
            14 * Math.sin(v * 21 + 2 * Math.sin(u * 2) + Math.cos(v * 3)) +
            9 * cloud
          : surface === "metal"
            ? 241 + 6 * Math.sin(v * 74) + 4 * cloud
            : surface === "sandstone"
              ? 227 + 9 * cloud + 5 * Math.sin(v * 27 + Math.sin(u))
              : surface === "plaster"
                ? 246 + 4 * cloud
                : surface === "paving"
                  ? 222 +
                    14 * cloud -
                    (x % 128 < 2 || (y + (x < 128 ? 0 : 64)) % 128 < 2 ? 24 : 0)
                  : 238 + 9 * cloud + 4 * Math.sin(u * 19 + v * 13);
      const value = shade + (noise - 0.5) * (surface === "stone" ? 23 : 11);
      const index = (y * size + x) * 4;
      pixels.data[index] =
        pixels.data[index + 1] =
        pixels.data[index + 2] =
          value;
      pixels.data[index + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(surface === "wood" ? 2 : 4, 4);
  texture.anisotropy = 4;
  return texture;
}

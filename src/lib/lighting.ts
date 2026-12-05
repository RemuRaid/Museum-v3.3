export const lightingModes = ["Day", "Late Noon", "Night"] as const;
export type LightingMode = (typeof lightingModes)[number];

// Direction points from the atrium toward the sun. Negative Z is the garden.
// Gallery light intensities are in candela. Artwork fill is a small baked lift.
export const galleryLighting = {
  artworkIntensity: 150,
  artworkColor: 0xfff8ed,
  artworkFill: 0.4,
  seatingIntensity: 40,
  seatingColor: 0xffc28a,
};

export const lightingPresets = {
  Day: {
    horizon: 0xc8e5ee,
    zenith: 0x4299cf,
    fog: 0xcde4eb,
    sun: 0xfff0d4,
    direction: [-32, 75, -24],
    direct: 2.6,
    ambient: 1.65,
    lamps: 55,
    exposure: 1.05,
    cloud: 0xe0edf5,
  },
  "Late Noon": {
    horizon: 0xf0c4a3,
    zenith: 0x719bc3,
    fog: 0xc0cfe1,
    sun: 0xffd1a0,
    direction: [-15, 33, -72],
    direct: 2.7,
    ambient: 1.42,
    lamps: 91,
    exposure: 1.16,
    cloud: 0xcbdced,
  },
  Night: {
    horizon: 0x3c577e,
    zenith: 0x101b39,
    fog: 0x293754,
    sun: 0xb5ccff,
    direction: [37, 43, -52],
    direct: 0.75,
    ambient: 0.88,
    lamps: 255,
    exposure: 1.25,
    cloud: 0x809bc4,
  },
} satisfies Record<
  LightingMode,
  {
    horizon: number;
    zenith: number;
    fog: number;
    sun: number;
    direction: [number, number, number];
    direct: number;
    ambient: number;
    lamps: number;
    exposure: number;
    cloud: number;
  }
>;

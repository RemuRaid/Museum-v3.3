// Coordinates are fractions of gallery depth and width. Depth starts at the door.
// Display footprints are in metres. Offset zero is the doorway's central axis.
type Position = [depth: number, offset: number];
type Display = [
  ...Position,
  length: number,
  width: number,
  kind: "case" | "bench" | "screen" | "plinth",
];
type GalleryLayout = {
  centerpiece: Position;
  displays: Display[];
  studies: Position[];
};

export const galleryLayouts: GalleryLayout[] = [
  // Egyptian Gallery: a processional aisle between rows of low cases.
  {
    centerpiece: [0.72, 0],
    displays: [
      [0.23, -0.24, 3, 1.35, "case"],
      [0.23, 0.24, 3, 1.35, "case"],
      [0.48, -0.24, 3, 1.35, "case"],
      [0.48, 0.24, 3, 1.35, "case"],
    ],
    studies: [
      [0.985, -0.27],
      [0.985, 0],
      [0.985, 0.27],
    ],
  },
  // Classical Gallery: a sculpture court with seating at its edges.
  {
    centerpiece: [0.52, 0],
    displays: [
      [0.45, -0.34, 4, 1, "bench"],
      [0.45, 0.34, 4, 1, "bench"],
      [0.76, -0.23, 1.6, 1.6, "plinth"],
      [0.76, 0.23, 1.6, 1.6, "plinth"],
    ],
    studies: [
      [0.985, -0.28],
      [0.985, 0],
      [0.985, 0.28],
    ],
  },
  // Painting Gallery: staggered picture screens form two viewing bays.
  {
    centerpiece: [0.73, 0.23],
    displays: [
      [0.29, 0.28, 3, 0.9, "bench"],
      [0.58, -0.31, 3, 0.9, "bench"],
    ],
    studies: [
      [0.29, -0.25],
      [0.56, 0.22],
      [0.985, -0.22],
    ],
  },
  // Modern Art: an asymmetric field of sculpture islands.
  {
    centerpiece: [0.41, -0.24],
    displays: [
      [0.21, 0.25, 2.4, 2.4, "plinth"],
      [0.58, 0.23, 2.2, 2.2, "plinth"],
      [0.79, -0.23, 2.6, 2.4, "plinth"],
    ],
    studies: [
      [0.985, -0.27],
      [0.75, 0.29],
      [0.985, 0.23],
    ],
  },
  // Interactive Media: a central aisle between media stations.
  {
    centerpiece: [0.78, 0],
    displays: [
      [0.27, -0.24, 2.2, 2.6, "screen"],
      [0.27, 0.24, 2.2, 2.6, "screen"],
      [0.54, -0.27, 2, 2, "screen"],
      [0.54, 0.27, 2, 2, "screen"],
    ],
    studies: [
      [0.985, -0.26],
      [0.985, 0],
      [0.985, 0.26],
    ],
  },
  // Temporary Exhibits: alternating bays and a final feature at the back.
  {
    centerpiece: [0.81, 0.22],
    displays: [
      [0.22, -0.24, 3, 2, "case"],
      [0.47, 0.24, 3, 2, "case"],
      [0.66, -0.23, 2.4, 1.8, "plinth"],
    ],
    studies: [
      [0.36, 0.25],
      [0.63, 0.25],
      [0.985, -0.23],
    ],
  },
  // Special Exhibitions: a low display suite opens to a rear alcove.
  {
    centerpiece: [0.76, -0.21],
    displays: [
      [0.21, -0.22, 4, 1.5, "case"],
      [0.36, 0.18, 5, 2, "case"],
      [0.65, 0.31, 3, 1, "bench"],
    ],
    studies: [
      [0.51, -0.29],
      [0.985, 0],
      [0.985, 0.27],
    ],
  },
  // Photography: quiet screening bays, with a shared bench near the end.
  {
    centerpiece: [0.8, -0.28],
    displays: [
      [0.39, 0, 3, 0.9, "bench"],
      [0.73, 0.12, 3, 0.9, "bench"],
    ],
    studies: [
      [0.32, -0.26],
      [0.49, 0.28],
      [0.985, 0.23],
    ],
  },
  // Drawings & Prints: flat cases in a reading room.
  {
    centerpiece: [0.55, 0.27],
    displays: [
      [0.23, -0.18, 4, 2, "case"],
      [0.48, -0.22, 4, 2, "case"],
      [0.75, -0.19, 4, 2, "case"],
    ],
    studies: [
      [0.31, 0.29],
      [0.985, -0.22],
      [0.985, 0.23],
    ],
  },
  // Immersive Art: an open chamber with a wide route around the ribbons.
  {
    centerpiece: [0.58, 0],
    displays: [
      [0.24, -0.33, 4, 1, "bench"],
      [0.24, 0.33, 4, 1, "bench"],
      [0.78, 0.35, 4, 1, "bench"],
    ],
    studies: [
      [0.985, -0.29],
      [0.985, 0],
      [0.985, 0.29],
    ],
  },
  // Design Gallery: alternating worktables along a diagonal.
  {
    centerpiece: [0.68, 0.24],
    displays: [
      [0.22, -0.25, 4, 2, "case"],
      [0.33, 0.18, 3, 2, "plinth"],
      [0.55, -0.16, 4, 1.6, "case"],
      [0.8, -0.26, 3, 2, "plinth"],
    ],
    studies: [
      [0.49, 0.31],
      [0.985, -0.23],
      [0.985, 0.24],
    ],
  },
  // Conservation Studio: perimeter workbenches around a treatment island.
  {
    centerpiece: [0.49, 0],
    displays: [
      [0.31, -0.34, 6, 1.25, "case"],
      [0.62, 0.34, 7, 1.25, "case"],
      [0.77, -0.27, 4, 1.35, "case"],
    ],
    studies: [
      [0.985, -0.27],
      [0.985, 0],
      [0.985, 0.27],
    ],
  },
];

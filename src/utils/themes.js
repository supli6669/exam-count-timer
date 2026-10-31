export const COLOR_PALETTES = [
  { id: 'ink', name: 'Giấy & mực' },
  { id: 'sage', name: 'Sage' },
  { id: 'latte', name: 'Latte' },
  { id: 'lavender', name: 'Oải hương' },
  { id: 'rose', name: 'Hồng đất' },
  { id: 'graphite', name: 'Than chì' },
];

export const isColorPalette = value => COLOR_PALETTES.some(palette => palette.id === value);

export const COLOR_PALETTES = [
  { id: 'sage', name: 'Mint' },
  { id: 'ink', name: 'Xanh trời' },
  { id: 'lavender', name: 'Lilac' },
  { id: 'rose', name: 'Hồng đào' },
  { id: 'latte', name: 'Latte' },
  { id: 'graphite', name: 'Than chì' },
];

export const isColorPalette = value => COLOR_PALETTES.some(palette => palette.id === value);

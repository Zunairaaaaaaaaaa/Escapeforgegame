// Shared look per chapter, and the standard exit door.
export const themes = {
  library: { theme: 'library', scene: 'study', chapter: 'Library', background: '#2b2438', floor: '#3a2f48' },
  lab: { theme: 'lab', scene: 'chem', chapter: 'Laboratory', background: '#16363b', floor: '#24494e' },
  mansion: { theme: 'mansion', scene: 'foyer', chapter: 'Haunted Mansion', background: '#171322', floor: '#241d33', dark: true }
}

export const door = {
  id: 'door',
  art: 'door',
  name: 'Exit Door',
  x: 730,
  y: 70,
  w: 180,
  h: 340,
  color: '#5a3e2b',
  icon: '🚪'
}

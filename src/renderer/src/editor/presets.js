// Toolbox entries: what the user can drag into a room.
export const presets = [
  { name: 'Bookshelf', art: 'bookshelf', icon: '📚', color: '#6b4a2f', w: 180, h: 280 },
  { name: 'Painting', art: 'painting', icon: '🖼️', color: '#2a9d8f', w: 140, h: 110 },
  { name: 'Desk', art: 'desk', icon: '🗄️', color: '#8a5a3b', w: 220, h: 100 },
  { name: 'Chest', art: 'chest', icon: '🧰', color: '#8a5a3b', w: 140, h: 100 },
  { name: 'Safe', art: 'safe', icon: '🔒', color: '#444444', w: 120, h: 110 },
  { name: 'Clock', art: 'clock', icon: '🕰️', color: '#e9c46a', w: 80, h: 80 },
  { name: 'Lamp', art: 'lamp', icon: '💡', color: '#e9c46a', w: 60, h: 100 },
  { name: 'Globe', art: 'globe', icon: '🌍', color: '#2a9d8f', w: 100, h: 120 },
  { name: 'Plant', art: 'plant', icon: '🪴', color: '#3f7d4e', w: 80, h: 120 },
  { name: 'Mirror', art: 'mirror', icon: '🪞', color: '#6d8aa0', w: 120, h: 200 },
  { name: 'Terminal', art: 'terminal', icon: '⌨️', color: '#3d5a6c', w: 160, h: 100 },
  { name: 'Exit Door', art: 'door', icon: '🚪', color: '#5a3e2b', w: 170, h: 320, exit: true, message: 'You escaped!' }
]

let counter = 0
export function newId() {
  counter += 1
  return 'o' + Date.now().toString(36) + counter
}

export function fromPreset(p, x, y) {
  return {
    id: newId(),
    name: p.name,
    art: p.art ?? '',
    icon: p.icon,
    color: p.color,
    w: p.w,
    h: p.h,
    x,
    y,
    message: p.message ?? '',
    exit: !!p.exit
  }
}

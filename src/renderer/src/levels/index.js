import tutorial from './tutorial.js'
import library from './library.js'
import lab from './lab.js'
import mansion from './mansion.js'

// Campaign: 10 levels in 3 chapters.
export const chapters = [
  { name: 'Library', levels: [tutorial, ...library] },
  { name: 'Laboratory', levels: lab },
  { name: 'Haunted Mansion', levels: mansion }
]

export const allLevels = chapters.flatMap((c) => c.levels)

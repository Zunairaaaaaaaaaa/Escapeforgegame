// Campaign layout as plain ids (also used by the main process for chapter achievements).
export const CAMPAIGN = [
  { chapter: 'Library', ids: ['tutorial', 'reading', 'archive', 'grandlib'] },
  { chapter: 'Laboratory', ids: ['chem', 'server', 'reactor'] },
  { chapter: 'Haunted Mansion', ids: ['foyer', 'cellar', 'finale'] }
]
export const ALL_LEVEL_IDS = CAMPAIGN.flatMap((c) => c.ids)

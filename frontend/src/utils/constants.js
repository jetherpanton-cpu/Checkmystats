// frontend/src/utils/constants.js
// Static display label constants extracted from the former skillData.js.
// These are pure UI strings — they never change and don't come from the backend.

// Indexed by node.tier (0–4). Tier 3 is the credential hub tier that sits
// between a specialization and the roles it unlocks.
export const TIER_LABEL = ['Foundation', 'Advanced', 'Specialization', 'Credential', 'Career']

export const EDU_LABELS = { elem: 'Elementary', middle: 'Middle School', hs: 'High School' }

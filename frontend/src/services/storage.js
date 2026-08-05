// frontend/src/services/storage.js
//
// Per-profile persistence in localStorage. Everything the user produces —
// which profile they are, skill progress, tracked careers — lives here now
// that there is no database behind the app.

const PROFILE_KEY = 'cms.profile'

/** Progress is namespaced per profile so two people on one browser don't collide. */
const scopedKey = (profileId, name) => `cms.${profileId}.${name}`

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    // Corrupt entry or storage disabled (private mode, blocked cookies) —
    // fall back rather than taking the whole app down.
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

// ── Profile ────────────────────────────────────────────────────────────

export function getProfile() {
  return read(PROFILE_KEY, null)
}

export function saveProfile({ name, email }) {
  const trimmedName = (name || '').trim()
  const trimmedEmail = (email || '').trim()
  const profile = {
    // Derived from the email so returning with the same address restores
    // that profile's progress.
    id: (trimmedEmail || trimmedName).toLowerCase() || 'local',
    name: trimmedName || trimmedEmail || 'Local user',
    email: trimmedEmail,
    createdAt: new Date().toISOString(),
  }
  write(PROFILE_KEY, profile)
  return profile
}

export function clearProfile() {
  try {
    localStorage.removeItem(PROFILE_KEY)
  } catch {
    /* nothing we can do */
  }
}

// ── Skill status ───────────────────────────────────────────────────────

export function getSkillStatuses(profileId) {
  return read(scopedKey(profileId, 'skills'), {})
}

export function setSkillStatus(profileId, skillId, status) {
  const all = getSkillStatuses(profileId)
  if (status === 'not_started') delete all[skillId]
  else all[skillId] = status
  write(scopedKey(profileId, 'skills'), all)
  return all
}

// ── Tracked careers ────────────────────────────────────────────────────

export function getCareers(profileId) {
  const value = read(scopedKey(profileId, 'careers'), [])
  return Array.isArray(value) ? value : []
}

export function setCareers(profileId, ids) {
  write(scopedKey(profileId, 'careers'), ids)
  return ids
}

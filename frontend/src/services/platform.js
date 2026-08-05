// frontend/src/services/platform.js
//
// Replaces the old HTTP client. The taxonomy is bundled with the app and the
// user's own progress lives in localStorage, so nothing here touches the
// network. The functions stay async so callers keep their loading/error
// handling unchanged.

import { graph, nodeById, categoryByCode } from '../data'
import {
  getProfile,
  getSkillStatuses,
  setSkillStatus,
  getCareers,
  setCareers,
} from './storage'

const ok = value => Promise.resolve(value)
const fail = message => Promise.reject(new Error(message))

function currentProfileId() {
  return getProfile()?.id ?? 'local'
}

// ── Graph ──────────────────────────────────────────────────────────────

export const getGraph = () => ok(graph)

export const getNode = nodeId =>
  nodeById[nodeId] ? ok(nodeById[nodeId]) : fail(`Node '${nodeId}' not found`)

/** Same match rule the /search endpoint used: name, summary, or category name. */
export const searchNodes = query => {
  const q = (query || '').trim().toLowerCase()
  if (!q) return ok([])
  const results = graph.nodes
    .filter(n =>
      (n.display_name || '').toLowerCase().includes(q) ||
      (n.summary || '').toLowerCase().includes(q) ||
      (categoryByCode[n.subject_category]?.name || '').toLowerCase().includes(q)
    )
    .sort((a, b) => a.tier - b.tier)
    .slice(0, 20)
  return ok(results)
}

let adjacency = null
function forwardAdjacency() {
  if (!adjacency) {
    adjacency = {}
    for (const e of graph.edges) (adjacency[e.source] ??= []).push(e.target)
  }
  return adjacency
}

/** Shortest prerequisite route between two skills (breadth-first, as before). */
export const getPath = (startId, endId) => {
  if (!nodeById[startId]) return fail(`Start node '${startId}' not found`)
  if (!nodeById[endId]) return fail(`End node '${endId}' not found`)

  let path = null
  if (startId === endId) {
    path = [startId]
  } else {
    const adj = forwardAdjacency()
    const visited = new Set([startId])
    const queue = [[startId]]
    outer: while (queue.length) {
      const current = queue.shift()
      for (const next of adj[current[current.length - 1]] || []) {
        if (next === endId) { path = [...current, next]; break outer }
        if (!visited.has(next)) {
          visited.add(next)
          queue.push([...current, next])
        }
      }
    }
  }

  if (!path) return fail('No path exists between these nodes')
  return ok({
    path,
    total_hours: path.reduce((sum, id) => sum + (nodeById[id]?.hrs || 0), 0),
    node_count: path.length,
  })
}

// ── User skill status ──────────────────────────────────────────────────

export const getUserSkills = () => ok(getSkillStatuses(currentProfileId()))

export const updateSkillStatus = (skillId, status) =>
  ok(setSkillStatus(currentProfileId(), skillId, status))

// ── User career paths ──────────────────────────────────────────────────

export const getUserCareers = () => ok(getCareers(currentProfileId()))

export const addUserCareer = targetId => {
  const id = currentProfileId()
  const ids = getCareers(id)
  return ok(ids.includes(targetId) ? ids : setCareers(id, [...ids, targetId]))
}

export const removeUserCareer = targetId => {
  const id = currentProfileId()
  return ok(setCareers(id, getCareers(id).filter(c => c !== targetId)))
}

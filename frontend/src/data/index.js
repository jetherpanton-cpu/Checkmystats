// frontend/src/data/index.js
//
// The skill taxonomy ships with the bundle. These three files are generated
// from supabase/migrations/003–005 and 009 (see scripts/generate-data.py);
// edit the migrations and regenerate rather than hand-editing the JSON.
import categories from './categories.json'
import nodes from './nodes.json'
import edges from './edges.json'

export { categories, nodes, edges }

/** The whole graph in the shape the UI expects. */
export const graph = { nodes, edges, categories }

export const nodeById = Object.fromEntries(nodes.map(n => [n.id, n]))
export const categoryByCode = Object.fromEntries(categories.map(c => [c.code, c]))

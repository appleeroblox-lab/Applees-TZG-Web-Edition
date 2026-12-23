import { profile } from './land.js'

export const terrain = { field: null, body: null }
export function selectBody(body) {
  terrain.body = body
  terrain.field = profile(body)
  return terrain.field
}

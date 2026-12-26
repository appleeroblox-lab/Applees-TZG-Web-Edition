import { build } from './land.js?v=328.2'
self.onmessage = ({ data }) => {
  const mesh = build(...data)
  self.postMessage(mesh, [mesh.p.buffer, mesh.c.buffer, mesh.i.buffer])
}

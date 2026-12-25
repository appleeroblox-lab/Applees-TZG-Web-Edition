import { build } from './land.js?v=327.3'
self.onmessage = ({ data }) => {
  const mesh = build(...data)
  self.postMessage(mesh, [mesh.p.buffer, mesh.c.buffer, mesh.i.buffer])
}

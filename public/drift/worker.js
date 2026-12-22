import { build } from './land.js'
self.onmessage = ({ data }) => {
  const mesh = build(...data)
  self.postMessage(mesh, [mesh.p.buffer, mesh.c.buffer, mesh.i.buffer])
}

import * as T from '../vendor/three.module.js'
// Blender export contract: a single baked mesh, indexed primitives, plain PBR colors.
export function decode(bytes) {
  const view = new DataView(bytes)
  if (view.getUint32(0, true) !== 0x46546c67) throw Error('Invalid base GLB')
  const size = view.getUint32(12, true),
    offset = size + 28
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, size)))
  function array(id) {
    const a = doc.accessors[id],
      b = doc.bufferViews[a.bufferView]
    const Type = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType]
    if (!Type || b.byteStride) throw Error('Unsupported base accessor')
    return new Type(
      bytes,
      offset + (b.byteOffset || 0) + (a.byteOffset || 0),
      a.count * (a.type === 'VEC3' ? 3 : 1),
    )
  }
  const group = new T.Group()
  for (const prim of doc.meshes[0].primitives) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(array(prim.attributes.POSITION), 3))
    g.setAttribute('normal', new T.BufferAttribute(array(prim.attributes.NORMAL), 3))
    g.setIndex(new T.BufferAttribute(array(prim.indices), 1))
    const m = doc.materials[prim.material],
      color = new T.Color().fromArray(m.pbrMetallicRoughness.baseColorFactor)
    const mesh = new T.Mesh(
      g,
      new T.MeshLambertMaterial({ color, side: T.DoubleSide, emissive: m.name === 'ffc64a' ? 0xffa31e : 0 }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}
const assets = new Map()
export async function loadSite(earth) {
  const name = earth ? 'earth' : 'base'
  if (!assets.has(name)) {
    const get = async (ext, method) => {
      const response = await fetch(new URL('./' + name + ext, import.meta.url))
      if (!response.ok) throw Error('Failed to load ' + name + ext)
      return response[method]()
    }
    assets.set(
      name,
      Promise.all([get('.glb', 'arrayBuffer'), get('.json', 'json')]).catch((e) => {
        assets.delete(name)
        throw e
      }),
    )
  }
  const [data, boxes] = await assets.get(name)
  return { model: decode(data), boxes: boxes.slice() }
}

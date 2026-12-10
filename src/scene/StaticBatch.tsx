import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Statik dekor birleştirici: içindeki hareketsiz mesh'leri materyale göre
 * tek mesh'te birleştirir (yüzlerce draw call → birkaç düzine).
 * Entegre GPU'lu dizüstü bilgisayarlarda akıcılık için kritik.
 * Animasyonlu bileşenler (karakterler, ateş, ön duvar) bunun DIŞINDA tutulur.
 */
export function StaticBatch({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null!)
  useLayoutEffect(() => {
    const root = group.current
    root.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
    const buckets = new Map<string, { mat: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[] }>()
    const originals: THREE.Mesh[] = []
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || Array.isArray(m.material) || m.userData.noBatch) return
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
      if (!g.attributes.normal) g.computeVertexNormals()
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))
      const key = `${m.material.uuid}|${m.castShadow}|${m.receiveShadow}`
      let b = buckets.get(key)
      if (!b) buckets.set(key, (b = { mat: m.material, cast: m.castShadow, receive: m.receiveShadow, geos: [] }))
      b.geos.push(g)
      originals.push(m)
    })
    const merged: THREE.Mesh[] = []
    for (const b of buckets.values()) {
      const geo = mergeGeometries(b.geos, false)
      b.geos.forEach((g) => g.dispose())
      if (!geo) continue
      geo.computeBoundingSphere()
      const mesh = new THREE.Mesh(geo, b.mat)
      mesh.castShadow = b.cast
      mesh.receiveShadow = b.receive
      mesh.matrixAutoUpdate = false
      merged.push(mesh)
    }
    // Birleştirilen orijinaller sahne ağacından çıkarılır (her karede
    // matris güncellemesi ve gezinme maliyeti olmasın). Gruplar, ışıklar ve
    // noBatch mesh'ler yerinde kalır.
    const parents = originals.map((m) => m.parent)
    originals.forEach((m) => m.parent?.remove(m))
    merged.forEach((m) => root.add(m))
    return () => {
      merged.forEach((m) => {
        root.remove(m)
        m.geometry.dispose()
      })
      originals.forEach((m, i) => parents[i]?.add(m))
    }
  }, [])
  return <group ref={group}>{children}</group>
}

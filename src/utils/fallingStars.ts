import * as THREE from 'three'

export interface FallingStar {
  x: number
  y: number
  z: number
  speed: number
  rotation: number
  size: number
}

export interface FallingStarField {
  mesh: THREE.InstancedMesh
  trails: THREE.InstancedMesh
  stars: FallingStar[]
  dummy: THREE.Object3D
  trailDummy: THREE.Object3D
  top: number
  bottom: number
}

export function createFallingStars(
  count: number,
  width: number,
  top: number,
  bottom: number,
  depth: number,
  depthCenter = 0,
): FallingStarField {
  const shape = new THREE.Shape()
  for (let point = 0; point < 16; point++) {
    const radius = point % 2 === 0 ? 0.1 : 0.045
    const angle = (point / 16) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (point === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const mesh = new THREE.InstancedMesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      steps: 1,
    }),
    new THREE.MeshPhysicalMaterial({
      color: '#ffe0a0',
      metalness: 0.48,
      roughness: 0.2,
      clearcoat: 0.8,
      emissive: '#d89a39',
      emissiveIntensity: 0.42,
    }),
    count,
  )
  mesh.geometry.translate(0, 0, -0.0175)
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  const trails = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.004, 0.014, 0.16, 5, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffe1a0', transparent: true, opacity: 0.5, depthWrite: false }),
    count,
  )
  trails.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  const stars: FallingStar[] = []
  const dummy = new THREE.Object3D()
  const trailDummy = new THREE.Object3D()
  for (let index = 0; index < count; index++) {
    const angle = index * 2.399
    const star: FallingStar = {
      x: Math.cos(angle) * width * (0.32 + (index % 4) * 0.06),
      y: bottom + (index / count) * (top - bottom),
      z: depthCenter + Math.sin(angle) * depth,
      speed: 0.22 + (index % 5) * 0.045,
      rotation: angle,
      size: 0.35 + (index % 4) * 0.08,
    }
    stars.push(star)
    dummy.position.set(star.x, star.y, star.z)
    dummy.rotation.set(angle, angle * 0.7, angle * 0.4)
    dummy.scale.setScalar(star.size)
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
    trailDummy.position.set(star.x, star.y - 0.13, star.z)
    trailDummy.scale.setScalar(star.size)
    trailDummy.updateMatrix()
    trails.setMatrixAt(index, trailDummy.matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
  trails.instanceMatrix.needsUpdate = true
  return { mesh, trails, stars, dummy, trailDummy, top, bottom }
}

export function animateFallingStars(field: FallingStarField, delta: number, elapsed: number) {
  const { mesh, trails, stars, dummy, trailDummy, top, bottom } = field
  for (let index = 0; index < stars.length; index++) {
    const star = stars[index]
    star.y -= star.speed * delta
    if (star.y < bottom) star.y = top + (index % 3) * 0.08
    star.rotation += delta * 0.8
    dummy.position.set(star.x + Math.sin(elapsed + index) * 0.06, star.y, star.z)
    dummy.rotation.set(star.rotation, star.rotation * 0.7, star.rotation * 0.4)
    dummy.scale.setScalar(star.size)
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
    trailDummy.position.set(star.x + Math.sin(elapsed + index) * 0.06, star.y - 0.13, star.z)
    trailDummy.scale.setScalar(star.size)
    trailDummy.updateMatrix()
    trails.setMatrixAt(index, trailDummy.matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
  trails.instanceMatrix.needsUpdate = true
}

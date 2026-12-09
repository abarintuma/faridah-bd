import * as THREE from "three";

/** Curved, overlapping sugar petals rather than a spherical decoration. */
export function createSugarRose(color = "#bd6685") {
  const rose = new THREE.Group();
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.6,
    side: THREE.DoubleSide,
    sheen: 0.25,
    sheenColor: "#f4bdcc",
  });
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [],
    indices: number[] = [];
  const rows = 8,
    columns = 14;
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const angle = (u - 0.5) * Math.PI * 1.05;
      const radius = 0.07 + v * 0.17;
      positions.push(
        Math.sin(angle) * radius,
        v * 0.17 - Math.pow(v, 3) * 0.11 + Math.sin(u * Math.PI) * 0.035,
        Math.cos(angle) * radius,
      );
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        indices.push(
          a,
          a + 1,
          a + columns + 1,
          a + 1,
          a + columns + 2,
          a + columns + 1,
        );
      }
    }
  }
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  for (let ring = 0; ring < 3; ring++) {
    const count = ring === 0 ? 3 : 5;
    for (let index = 0; index < count; index++) {
      const petal = new THREE.Mesh(geometry, material);
      const scale = 0.43 + ring * 0.3;
      petal.scale.setScalar(scale);
      petal.rotation.y = (index / count) * Math.PI * 2 + ring * 0.6;
      petal.position.y = (2 - ring) * 0.055;
      petal.castShadow = true;
      petal.receiveShadow = true;
      rose.add(petal);
    }
  }
  return rose;
}

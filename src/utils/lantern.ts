import * as THREE from "three";

/** Local brasswork: six glass panels, pierced lattice, turned caps and a hanging ring. */
export function createBrassLantern() {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({
    color: "#bc884d",
    metalness: 0.82,
    roughness: 0.3,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: "#e2be7d",
    metalness: 0.72,
    roughness: 0.25,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: "#df934e",
    emissive: "#ffad55",
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.36,
    roughness: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 0.86, 6, 1, true),
    glass,
  );
  body.position.y = 0.05;
  group.add(body);
  const capProfile = [
    new THREE.Vector2(0.37, 0),
    new THREE.Vector2(0.4, 0.04),
    new THREE.Vector2(0.34, 0.1),
    new THREE.Vector2(0.29, 0.18),
    new THREE.Vector2(0.22, 0.25),
    new THREE.Vector2(0.12, 0.32),
    new THREE.Vector2(0.05, 0.36),
  ];
  const capGeometry = new THREE.LatheGeometry(capProfile, 24);
  for (const sign of [-1, 1]) {
    const cap = new THREE.Mesh(capGeometry, brass);
    cap.position.y = sign > 0 ? 0.5 : -0.4;
    if (sign < 0) cap.rotation.z = Math.PI;
    group.add(cap);
  }
  for (const y of [-0.4, -0.32, 0.42, 0.5]) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.022, 6, 6),
      edge,
    );
    band.rotation.x = Math.PI / 2;
    band.rotation.z = Math.PI / 6;
    band.position.y = y;
    group.add(band);
  }
  const barGeometry = new THREE.CylinderGeometry(0.014, 0.014, 0.86, 6);
  const latticeGeometry = new THREE.BoxGeometry(0.012, 0.34, 0.018);
  for (let side = 0; side < 6; side++) {
    const angle = (side * Math.PI) / 3;
    const post = new THREE.Mesh(barGeometry, edge);
    post.position.set(Math.sin(angle) * 0.33, 0.05, Math.cos(angle) * 0.33);
    group.add(post);
    const panel = new THREE.Group();
    panel.rotation.y = angle + Math.PI / 6;
    panel.position.set(
      Math.sin(angle + Math.PI / 6) * 0.29,
      0.05,
      Math.cos(angle + Math.PI / 6) * 0.29,
    );
    for (let row = 0; row < 3; row++) {
      for (const sign of [-1, 1]) {
        const diagonal = new THREE.Mesh(latticeGeometry, brass);
        diagonal.rotation.z = sign * 0.6;
        diagonal.position.y = (row - 1) * 0.24;
        panel.add(diagonal);
      }
    }
    group.add(panel);
  }
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.014, 7, 20),
    edge,
  );
  ring.position.y = 0.97;
  group.add(ring);
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.28, 16),
    new THREE.MeshStandardMaterial({ color: "#f8dfb4" }),
  );
  candle.position.y = -0.13;
  group.add(candle);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 12),
    new THREE.MeshBasicMaterial({ color: "#ffe2a3" }),
  );
  flame.position.y = 0.06;
  flame.scale.set(0.6, 1.8, 0.6);
  group.add(flame);
  group.userData.glass = glass;
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return group;
}

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createSugarRose } from "../utils/sugarRose";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  animateFallingStars,
  createFallingStars,
  type FallingStarField,
} from "../utils/fallingStars";

const props = defineProps<{ blownOut: boolean }>();
const host = ref<HTMLDivElement | null>(null);

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let resizeObserver: ResizeObserver | null = null;
let frameId = 0;
let cakeGroup: THREE.Group | null = null;
let controls: OrbitControls | null = null;
let environmentMap: THREE.Texture | null = null;
let environmentTarget: THREE.WebGLRenderTarget | null = null;
let flameMeshes: THREE.Object3D[] = [];
let flameGlow: THREE.PointLight | null = null;
let confetti: THREE.InstancedMesh | null = null;
let fallingStars: FallingStarField | null = null;
let cakeTexture: THREE.CanvasTexture | null = null;
const confettiPositions: THREE.Vector3[] = [];
const confettiVelocities: THREE.Vector3[] = [];
const confettiRotations: THREE.Euler[] = [];
const confettiSpin: THREE.Vector3[] = [];
const confettiDummy = new THREE.Object3D();
let confettiTime = 0;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let startedAt = 0;
let previousFrame = 0;

function makeDrippingIcing() {
  const segments = 96;
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const indices: number[] = [];
  for (let index = 0; index <= segments; index++) {
    const angle = (index / segments) * Math.PI * 2;
    const drip = Math.max(0, Math.sin(angle * 7 + 0.6)) ** 9;
    const lowerY = 0.34 - drip * 0.2;
    const offset = index * 6;
    positions[offset] = Math.cos(angle) * 1.235;
    positions[offset + 1] = 0.52;
    positions[offset + 2] = Math.sin(angle) * 1.235;
    positions[offset + 3] = Math.cos(angle) * 1.235;
    positions[offset + 4] = lowerY;
    positions[offset + 5] = Math.sin(angle) * 1.235;
    if (index < segments) {
      const top = index * 2;
      indices.push(top, top + 2, top + 1, top + 1, top + 2, top + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeCakeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context)
    throw new Error("Canvas 2D context is unavailable for the cake texture.");
  context.fillStyle = "#cf91a6";
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < 2800; index++) {
    context.globalAlpha = 0.035 + Math.random() * 0.08;
    context.fillStyle = index % 3 === 0 ? "#fff7ee" : "#aa5274";
    const size = 0.5 + Math.random() * 1.4;
    context.fillRect(
      Math.random() * canvas.width,
      Math.random() * canvas.height,
      size,
      size,
    );
  }
  context.globalAlpha = 1;
  cakeTexture = new THREE.CanvasTexture(canvas);
  cakeTexture.colorSpace = THREE.SRGBColorSpace;
  cakeTexture.wrapS = THREE.RepeatWrapping;
  cakeTexture.wrapT = THREE.RepeatWrapping;
  cakeTexture.repeat.set(3, 1);
  return cakeTexture;
}

function makeConfetti() {
  const count = 44;
  const palette = [
    new THREE.Color("#d7a752"),
    new THREE.Color("#ee84ab"),
    new THREE.Color("#9c4c7f"),
    new THREE.Color("#fff1cf"),
  ];
  const pieces = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.075, 0.14, 0.035),
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      roughness: 0.3,
      metalness: 0.18,
    }),
    count,
  );
  pieces.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  confettiPositions.length = 0;
  confettiVelocities.length = 0;
  confettiRotations.length = 0;
  confettiSpin.length = 0;
  for (let index = 0; index < count; index++) {
    pieces.setColorAt(index, palette[index % palette.length]);
    confettiPositions.push(new THREE.Vector3());
    confettiVelocities.push(new THREE.Vector3());
    confettiRotations.push(new THREE.Euler());
    confettiSpin.push(new THREE.Vector3());
    confettiDummy.updateMatrix();
    pieces.setMatrixAt(index, confettiDummy.matrix);
  }
  pieces.instanceMatrix.needsUpdate = true;
  pieces.visible = false;
  return pieces;
}

function startConfetti() {
  const pieces = confetti;
  if (!pieces || reduceMotion.matches) return;
  confettiTime = 2.2;
  pieces.visible = true;
  confettiPositions.forEach((position, index) => {
    const angle =
      (index / confettiPositions.length) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 0.8 + Math.random() * 1.5;
    position.set(
      Math.cos(angle) * 0.24,
      0.88 + Math.random() * 0.25,
      1.25 + Math.random() * 0.2,
    );
    confettiVelocities[index].set(
      Math.cos(angle) * speed,
      1.1 + Math.random() * 1.5,
      (Math.random() - 0.5) * 0.6,
    );
    confettiRotations[index].set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI,
    );
    confettiSpin[index].set(
      (Math.random() - 0.5) * 9,
      (Math.random() - 0.5) * 9,
      (Math.random() - 0.5) * 9,
    );
    confettiDummy.position.copy(position);
    confettiDummy.rotation.copy(confettiRotations[index]);
    confettiDummy.updateMatrix();
    pieces.setMatrixAt(index, confettiDummy.matrix);
  });
  pieces.instanceMatrix.needsUpdate = true;
}

function buildCake() {
  if (!scene) return;
  cakeGroup = new THREE.Group();
  scene.add(cakeGroup);
  flameMeshes = [];

  const blush = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    map: makeCakeTexture(),
    bumpMap: cakeTexture,
    bumpScale: 0.012,
    roughness: 0.31,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  });
  const icing = new THREE.MeshPhysicalMaterial({
    color: "#fff3e7",
    roughness: 0.2,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2,
  });
  const gold = new THREE.MeshPhysicalMaterial({
    color: "#d8b46c",
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 0.45,
  });
  const stand = new THREE.MeshPhysicalMaterial({
    color: "#fff9f3",
    metalness: 0.26,
    roughness: 0.24,
    clearcoat: 0.55,
  });

  const standPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 0.1, 64),
    gold,
  );
  standPlate.position.y = -0.45;
  cakeGroup.add(standPlate);
  const standStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.22, 0.45, 28),
    stand,
  );
  standStem.position.y = -0.73;
  cakeGroup.add(standStem);
  const standFoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.84, 0.12, 48),
    stand,
  );
  standFoot.position.y = -1.02;
  cakeGroup.add(standFoot);

  const cakeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.24, 0.88, 64),
    blush,
  );
  cakeBody.position.y = 0.03;
  cakeGroup.add(cakeBody);
  const frostingTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.23, 1.23, 0.1, 64),
    icing,
  );
  frostingTop.position.y = 0.5;
  cakeGroup.add(frostingTop);
  const icingDrips = new THREE.Mesh(makeDrippingIcing(), icing);
  cakeGroup.add(icingDrips);
  const topPiping = new THREE.Mesh(
    new THREE.TorusGeometry(1.13, 0.045, 8, 64),
    icing,
  );
  topPiping.rotation.x = Math.PI / 2;
  topPiping.position.y = 0.55;
  cakeGroup.add(topPiping);
  const goldRibbon = new THREE.Mesh(
    new THREE.TorusGeometry(1.225, 0.026, 6, 64),
    gold,
  );
  goldRibbon.rotation.x = Math.PI / 2;
  goldRibbon.position.y = -0.25;
  cakeGroup.add(goldRibbon);

  for (let index = 0; index < 12; index++) {
    const angle = (index / 12) * Math.PI * 2;
    const rosette = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 14, 10),
      icing,
    );
    rosette.scale.set(1, 0.65, 1);
    rosette.position.set(Math.cos(angle) * 1.08, 0.57, Math.sin(angle) * 1.08);
    cakeGroup.add(rosette);
  }

  const rosetteShape = new THREE.Shape();
  for (let point = 0; point < 16; point++) {
    const radius = point % 2 === 0 ? 0.23 : 0.1;
    const angle = (point / 16) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) rosetteShape.moveTo(x, y);
    else rosetteShape.lineTo(x, y);
  }
  rosetteShape.closePath();
  const rosette = new THREE.Mesh(new THREE.ShapeGeometry(rosetteShape), gold);
  rosette.rotation.x = -Math.PI / 2;
  rosette.position.set(0, 0.56, -0.5);
  cakeGroup.add(rosette);

  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * Math.PI * 2 + 0.3;
    const rose = createSugarRose(index % 2 ? "#d692a7" : "#b45a7b");
    rose.position.set(Math.cos(angle) * 0.85, 0.56, Math.sin(angle) * 0.85);
    rose.rotation.y = angle;
    cakeGroup.add(rose);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), gold);
    leaf.scale.set(1.1, 0.1, 0.45);
    leaf.rotation.y = -angle + 0.5;
    leaf.position.set(
      Math.cos(angle + 0.22) * 0.9,
      0.58,
      Math.sin(angle + 0.22) * 0.9,
    );
    cakeGroup.add(leaf);
  }
  // Tiny geometric gold reliefs follow the curved frosting.
  const reliefGeometry = new THREE.ExtrudeGeometry(rosetteShape, {
    depth: 0.009,
    bevelEnabled: false,
  });
  for (let index = 0; index < 10; index++) {
    const angle = (index / 10) * Math.PI * 2;
    const relief = new THREE.Mesh(reliefGeometry, gold);
    relief.scale.setScalar(0.42);
    relief.position.set(Math.sin(angle) * 1.245, 0.02, Math.cos(angle) * 1.245);
    relief.rotation.y = angle;
    cakeGroup.add(relief);
  }
  const sprinkleMaterial = new THREE.MeshStandardMaterial({
    color: "#d49b6a",
    roughness: 0.35,
  });
  for (let index = 0; index < 18; index++) {
    const angle = (index / 18) * Math.PI * 2;
    const sprinkle = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 8, 8),
      sprinkleMaterial,
    );
    sprinkle.position.set(
      Math.cos(angle) * 1.18,
      0.28 + (index % 2) * 0.05,
      Math.sin(angle) * 1.18,
    );
    cakeGroup.add(sprinkle);
  }

  const candleMaterials = [
    new THREE.MeshStandardMaterial({ color: "#d56e9b", roughness: 0.38 }),
    new THREE.MeshStandardMaterial({
      color: "#d7b05f",
      metalness: 0.32,
      roughness: 0.35,
    }),
    new THREE.MeshStandardMaterial({ color: "#9e6389", roughness: 0.38 }),
  ];
  const flameMaterial = new THREE.MeshStandardMaterial({
    color: "#fff1b7",
    emissive: "#ffac50",
    emissiveIntensity: 2.1,
    roughness: 0.25,
  });

  for (let index = 0; index < 3; index++) {
    const x = (index - 1) * 0.53;
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.65, 16),
      candleMaterials[index],
    );
    candle.position.set(x, 0.88, 0.06);
    cakeGroup.add(candle);
    const wick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8),
      gold,
    );
    wick.position.set(x, 1.24, 0.06);
    cakeGroup.add(wick);
    const flameGroup = new THREE.Group();
    const outerFlame = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.04, 0.045),
          new THREE.Vector2(0.075, 0.13),
          new THREE.Vector2(0.061, 0.22),
          new THREE.Vector2(0.035, 0.3),
          new THREE.Vector2(0.012, 0.37),
          new THREE.Vector2(0, 0.39),
        ],
        16,
      ),
      new THREE.MeshBasicMaterial({ color: "#ff9b46" }),
    );
    const innerFlame = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0.015),
          new THREE.Vector2(0.025, 0.055),
          new THREE.Vector2(0.038, 0.12),
          new THREE.Vector2(0.022, 0.2),
          new THREE.Vector2(0.006, 0.24),
          new THREE.Vector2(0, 0.25),
        ],
        12,
      ),
      flameMaterial,
    );
    innerFlame.position.z = 0.008;
    flameGroup.add(outerFlame, innerFlame);
    flameGroup.position.set(x, 1.27, 0.06);
    flameGroup.visible = !props.blownOut;
    cakeGroup.add(flameGroup);
    flameMeshes.push(flameGroup);
  }
  flameGlow = new THREE.PointLight("#ffad50", 1.2, 2.8);
  flameGlow.position.set(0, 1.42, 0.22);
  flameGlow.visible = !props.blownOut;
  cakeGroup.add(flameGlow);

  cakeGroup.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  confetti = makeConfetti();
  scene.add(confetti);
  fallingStars = createFallingStars(6, 4, 2, -1.6, 0.1, -2);
  scene.add(fallingStars.trails, fallingStars.mesh);
}

function resize() {
  if (!host.value || !renderer || !camera) return;
  const width = Math.max(host.value.clientWidth, 1);
  const height = Math.max(host.value.clientHeight, 1);
  camera.aspect = width / height;
  camera.position.set(0, 2.6, 5.8);
  camera.updateProjectionMatrix();
  camera.lookAt(0, 0.3, 0);
  controls?.target.set(0, 0.3, 0);
  controls?.update();
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, width < 500 ? 1.35 : 1.7),
  );
  renderer.setSize(width, height, false);
  renderer.render(scene!, camera);
}

function animate(timestamp: number) {
  if (reduceMotion.matches) return;
  frameId = requestAnimationFrame(animate);
  const elapsed = (timestamp - startedAt) / 1000;
  const delta = Math.min((timestamp - previousFrame) / 1000, 0.05);
  previousFrame = timestamp;
  flameMeshes.forEach((flame, index) => {
    const flicker = 1 + Math.sin(elapsed * 8 + index * 2) * 0.045;
    flame.scale.y = flicker;
  });
  const pieces = confetti;
  if (pieces?.visible) {
    confettiTime -= delta;
    confettiPositions.forEach((position, index) => {
      const velocity = confettiVelocities[index];
      velocity.y -= 2.6 * delta;
      position.addScaledVector(velocity, delta);
      confettiRotations[index].x += confettiSpin[index].x * delta;
      confettiRotations[index].y += confettiSpin[index].y * delta;
      confettiRotations[index].z += confettiSpin[index].z * delta;
      confettiDummy.position.copy(position);
      confettiDummy.rotation.copy(confettiRotations[index]);
      confettiDummy.updateMatrix();
      pieces.setMatrixAt(index, confettiDummy.matrix);
    });
    pieces.instanceMatrix.needsUpdate = true;
    if (confettiTime <= 0) pieces.visible = false;
  }
  if (fallingStars) animateFallingStars(fallingStars, delta, elapsed);
  controls?.update();
  renderer?.render(scene!, camera!);
}

function updateMotion() {
  cancelAnimationFrame(frameId);
  if (controls) controls.enableDamping = !reduceMotion.matches;
  if (reduceMotion.matches) {
    if (confetti) confetti.visible = false;
    renderStill();
  } else {
    startedAt = performance.now();
    previousFrame = startedAt;
    frameId = requestAnimationFrame(animate);
  }
}
function renderStill() {
  if (scene && camera) renderer?.render(scene, camera);
}

onMounted(() => {
  if (!host.value) return;
  if (!("WebGLRenderingContext" in window)) {
    host.value.classList.add("webgl-unavailable");
    return;
  }
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: window.innerWidth > 600,
      powerPreference: "low-power",
    });
  } catch {
    host.value.classList.add("webgl-unavailable");
    return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.83;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  host.value.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  camera.position.set(0, 0.2, 6.7);
  camera.lookAt(0, 0.05, 0);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  environmentTarget = pmrem.fromScene(room);
  environmentMap = environmentTarget.texture;
  scene.environment = environmentMap;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight("#fff4e8", "#372331", 1.15));
  const keyLight = new THREE.DirectionalLight("#fff0d9", 2.6);
  keyLight.position.set(-3.4, 5, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 12;
  keyLight.shadow.bias = -0.0002;
  scene.add(keyLight);
  const fillLight = new THREE.PointLight("#f18ab5", 6, 10);
  fillLight.position.set(2.6, 0.4, 3);
  scene.add(fillLight);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.ShadowMaterial({ color: "#110c14", opacity: 0.45 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.1;
  floor.receiveShadow = true;
  scene.add(floor);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.1, 0);
  controls.enableDamping = true;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.autoRotate = false;
  controls.minPolarAngle = Math.PI * 0.32;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.enableDamping = !reduceMotion.matches;
  controls.addEventListener("change", () => {
    if (reduceMotion.matches) renderStill();
  });
  reduceMotion.addEventListener("change", updateMotion);
  renderer.domElement.style.touchAction = "pan-y";
  buildCake();
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host.value);
  resize();
  startedAt = performance.now();
  previousFrame = startedAt;
  if (!reduceMotion.matches) frameId = requestAnimationFrame(animate);
});

watch(
  () => props.blownOut,
  (blownOut) => {
    flameMeshes.forEach((flame) => {
      flame.visible = !blownOut;
    });
    if (flameGlow) flameGlow.visible = !blownOut;
    if (blownOut) startConfetti();
    if (scene && camera) renderer?.render(scene, camera);
  },
);

onBeforeUnmount(() => {
  cancelAnimationFrame(frameId);
  reduceMotion.removeEventListener("change", updateMotion);
  resizeObserver?.disconnect();
  controls?.dispose();
  scene?.traverse((object) => {
    if (
      object instanceof THREE.DirectionalLight ||
      object instanceof THREE.SpotLight
    )
      object.shadow.dispose();
    if (!(object instanceof THREE.Mesh) && !(object instanceof THREE.Points))
      return;
    if (object instanceof THREE.InstancedMesh) object.dispose();
    object.geometry.dispose();
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    materials.forEach((material) => material.dispose());
  });
  environmentTarget?.dispose();
  cakeTexture?.dispose();
  renderer?.dispose();
  renderer?.domElement.remove();
  renderer = null;
});
</script>

<template>
  <div
    ref="host"
    class="cake-stage"
    :class="{ 'candles-out': blownOut }"
    aria-hidden="true"
  >
    <div class="cake-fallback">
      <div class="cake-fallback-candles">
        <i v-for="candle in 3" :key="candle" :class="{ out: blownOut }"></i>
      </div>
      <div class="cake-fallback-top"></div>
      <div class="cake-fallback-body"></div>
      <div class="cake-fallback-plate"></div>
    </div>
  </div>
</template>

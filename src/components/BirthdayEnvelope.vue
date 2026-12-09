<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import * as THREE from "three";

const emit = defineEmits<{ opened: [] }>();
const host = ref<HTMLDivElement | null>(null);
const opening = ref(false);
const unavailable = ref(false);
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let flap: THREE.Group | null = null;
let note: THREE.Mesh | null = null;
let seal: THREE.Mesh | null = null;
let resizeObserver: ResizeObserver | null = null;
let frame = 0;
let start = 0;
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

function paper(points: [number, number][], color: string, depth = 0.025) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) =>
    index ? shape.lineTo(x, y) : shape.moveTo(x, y),
  );
  shape.closePath();
  return new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.008,
      bevelSegments: 2,
      steps: 1,
    }),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
  );
}
function render() {
  if (renderer && scene && camera) renderer.render(scene, camera);
}
function animate(time: number) {
  if (!start) start = time;
  const progress = motion.matches ? 1 : Math.min((time - start) / 1400, 1);
  if (flap) flap.rotation.x = -Math.PI * Math.min(progress / 0.55, 1) * 0.88;
  if (seal) seal.visible = progress < 0.12;
  if (note) note.position.y = Math.max(0, (progress - 0.4) / 0.6) * 0.85;
  render();
  if (progress < 1) frame = requestAnimationFrame(animate);
  else emit("opened");
}
function open() {
  if (opening.value) return;
  if (unavailable.value || motion.matches) {
    emit("opened");
    return;
  }
  opening.value = true;
  frame = requestAnimationFrame(animate);
}
onMounted(() => {
  if (!host.value) return;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    unavailable.value = true;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
  camera.position.set(0.6, 0.6, 5.7);
  camera.lookAt(0, 0.25, 0);
  scene.add(new THREE.HemisphereLight("#fff5e5", "#674059", 2.5));
  const light = new THREE.DirectionalLight("#fff1dc", 3);
  light.position.set(-3, 4, 5);
  scene.add(light);
  const envelope = new THREE.Group();
  envelope.rotation.y = -0.16;
  envelope.rotation.z = -0.035;
  scene.add(envelope);
  const back = paper(
    [
      [-1.65, -1],
      [1.65, -1],
      [1.65, 1],
      [-1.65, 1],
    ],
    "#dca8b9",
    0.065,
  );
  envelope.add(back);
  note = paper(
    [
      [-1.48, -0.85],
      [1.48, -0.85],
      [1.48, 0.9],
      [-1.48, 0.9],
    ],
    "#fffaf0",
  );
  const stationery = document.createElement("canvas");
  stationery.width = 512;
  stationery.height = 384;
  const ink = stationery.getContext("2d");
  if (ink) {
    ink.fillStyle = "#fff7e9";
    ink.fillRect(0, 0, 512, 384);
    ink.strokeStyle = "#c8a16c";
    ink.strokeRect(18, 18, 476, 348);
    ink.fillStyle = "#7b435a";
    ink.textAlign = "center";
    ink.font = "italic 32px Georgia";
    ink.fillText("My dearest Faridah,", 256, 93);
    ink.font = "20px Georgia";
    ink.fillText("You make life more beautiful.", 256, 150);
    ink.fillText("With love, Hamza", 256, 250);
    const stationeryTexture = new THREE.CanvasTexture(stationery);
    stationeryTexture.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 1.7),
      new THREE.MeshStandardMaterial({
        map: stationeryTexture,
        roughness: 0.85,
      }),
    );
    face.position.set(0, 0.02, 0.04);
    note.add(face);
    note.userData.stationeryTexture = stationeryTexture;
  }
  note.position.z = 0.09;
  envelope.add(note);
  // Folded paper panels share the same crease geometry and enclose the note.
  const front = paper(
    [
      [-1.65, -1],
      [1.65, -1],
      [1.65, 0.8],
      [0, -0.25],
      [-1.65, 0.8],
    ],
    "#f6dce4",
  );
  front.position.z = 0.18;
  envelope.add(front);
  flap = new THREE.Group();
  flap.position.set(0, 1, 0.24);
  const lid = paper(
    [
      [-1.65, 0],
      [1.65, 0],
      [0, -1.15],
    ],
    "#ffe8ed",
  );
  flap.add(lid);
  envelope.add(flap);
  seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.2, 0.06, 32),
    new THREE.MeshStandardMaterial({
      color: "#a94770",
      metalness: 0.2,
      roughness: 0.35,
    }),
  );
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0, -0.12, 0.32);
  const sealShape = new THREE.Shape();
  for (let index = 0; index < 16; index++) {
    const angle = (index / 16) * Math.PI * 2;
    const radius = index % 2 ? 0.065 : 0.12;
    if (index === 0)
      sealShape.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    else sealShape.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  sealShape.closePath();
  const emblem = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sealShape, { depth: 0.008, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({
      color: "#d8b67c",
      metalness: 0.7,
      roughness: 0.3,
    }),
  );
  emblem.rotation.x = -Math.PI / 2;
  emblem.position.y = 0.036;
  seal.add(emblem);
  const foil = new THREE.MeshStandardMaterial({
    color: "#cba565",
    metalness: 0.72,
    roughness: 0.32,
  });
  const trimPath = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.56, 0.88, 0.25),
      new THREE.Vector3(-1.56, -0.9, 0.25),
      new THREE.Vector3(1.56, -0.9, 0.25),
      new THREE.Vector3(1.56, 0.88, 0.25),
    ],
    false,
    "catmullrom",
    0,
  );
  envelope.add(
    new THREE.Mesh(new THREE.TubeGeometry(trimPath, 8, 0.008, 5, false), foil),
  );
  envelope.add(seal);
  host.value.appendChild(renderer.domElement);
  resizeObserver = new ResizeObserver(() => {
    if (!host.value || !camera || !renderer) return;
    camera.aspect =
      host.value.clientWidth / Math.max(host.value.clientHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(host.value.clientWidth, host.value.clientHeight, false);
    render();
  });
  resizeObserver.observe(host.value);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  resizeObserver?.disconnect();
  scene?.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    materials.forEach((material) => material.dispose());
  });
  note?.userData.stationeryTexture?.dispose();
  renderer?.dispose();
  renderer?.domElement.remove();
});
</script>

<template>
  <button
    class="envelope-object"
    type="button"
    :disabled="opening"
    aria-label="Open Faridah’s birthday envelope"
    @click="open"
  >
    <span ref="host" class="envelope-canvas" aria-hidden="true"></span>
    <span>{{
      opening
        ? "Unsealing your note…"
        : unavailable
          ? "Your birthday note is ready. Tap to open."
          : "For my dearest Faridah · tap to unseal"
    }}</span>
  </button>
</template>

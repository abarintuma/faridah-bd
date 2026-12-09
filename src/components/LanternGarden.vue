<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createBrassLantern } from "../utils/lantern";

const props = defineProps<{ selectedIndex: number | null }>();
const emit = defineEmits<{ selected: [index: number] }>();
const host = ref<HTMLDivElement | null>(null);
const unavailable = ref(false);
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let environment: THREE.WebGLRenderTarget | null = null;
let resizeObserver: ResizeObserver | null = null;
let frame = 0;
let started = 0;
let pointerDown: { x: number; y: number } | null = null;
const lanterns: THREE.Group[] = [];
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
function render() {
  if (scene && camera) renderer?.render(scene, camera);
}
function applySelection() {
  lanterns.forEach((lantern, index) => {
    const active = props.selectedIndex === index;
    const glass = lantern.userData.glass as THREE.MeshStandardMaterial;
    glass.emissiveIntensity = active ? 1.15 : 0.3;
    lantern.scale.setScalar(active ? 1.12 : 1);
  });
  render();
}
function animate(time: number) {
  if (motion.matches) return;
  frame = requestAnimationFrame(animate);
  lanterns.forEach((lantern, index) => {
    lantern.rotation.z = Math.sin((time - started) * 0.0007 + index) * 0.035;
  });
  render();
}
function updateMotion() {
  cancelAnimationFrame(frame);
  if (motion.matches) {
    lanterns.forEach((lantern) => {
      lantern.rotation.z = 0;
    });
    render();
  } else frame = requestAnimationFrame(animate);
}
function select(event: MouseEvent) {
  if (!host.value || !camera || !pointerDown) return;
  const distance = Math.hypot(
    event.clientX - pointerDown.x,
    event.clientY - pointerDown.y,
  );
  pointerDown = null;
  if (distance > 8) return;
  const b = host.value.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - b.left) / b.width) * 2 - 1,
    (-(event.clientY - b.top) / b.height) * 2 + 1,
  );
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(pointer, camera);
  let hit: THREE.Object3D | undefined = raycaster.intersectObjects(
    lanterns,
    true,
  )[0]?.object;
  while (hit && hit.userData.index === undefined) hit = hit.parent ?? undefined;
  if (hit) emit("selected", hit.userData.index);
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.72;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.style.touchAction = "pan-y";
  renderer.domElement.addEventListener("pointerdown", (event) => {
    pointerDown = { x: event.clientX, y: event.clientY };
  });
  renderer.domElement.addEventListener("pointercancel", () => {
    pointerDown = null;
  });
  renderer.domElement.addEventListener("click", select);
  host.value.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 0.1, 8.7);
  camera.lookAt(0, 0.1, 0);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  environment = pmrem.fromScene(room);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight("#ffe6c4", "#392037", 1.2));
  const key = new THREE.DirectionalLight("#ffe1ad", 2);
  key.position.set(-3, 4, 4);
  scene.add(key);
  for (let i = 0; i < 4; i++) {
    const lantern = createBrassLantern();
    lantern.userData.index = i;
    lantern.position.set((i - 1.5) * 1.48, i % 2 ? 0.2 : -0.1, 0);
    lantern.rotation.y = i * 0.25;
    const chain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 2, 5),
      new THREE.MeshStandardMaterial({
        color: "#b68d54",
        metalness: 0.8,
        roughness: 0.35,
      }),
    );
    chain.position.y = 2.05;
    lantern.add(chain);
    const light = new THREE.PointLight("#ffba65", 2, 2.5);
    light.position.y = 0.05;
    lantern.add(light);
    lanterns.push(lantern);
    scene.add(lantern);
  }
  resizeObserver = new ResizeObserver(() => {
    if (!host.value || !renderer || !camera) return;
    const w = host.value.clientWidth,
      h = host.value.clientHeight;
    camera.aspect = w / Math.max(h, 1);
    camera.position.z = Math.max(6.6, 5.2 / camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  });
  resizeObserver.observe(host.value);
  motion.addEventListener("change", updateMotion);
  applySelection();
  started = performance.now();
  updateMotion();
});
watch(() => props.selectedIndex, applySelection);
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  resizeObserver?.disconnect();
  motion.removeEventListener("change", updateMotion);
  renderer?.domElement.removeEventListener("click", select);
  scene?.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    materials.forEach((material) => material.dispose());
  });
  environment?.dispose();
  renderer?.dispose();
  renderer?.domElement.remove();
});
</script>
<template>
  <div ref="host" class="lantern-stage">
    <p v-if="unavailable" class="scene-status" role="status">
      Your little lights are waiting. Choose a note below.
    </p>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  animateFallingStars,
  createFallingStars,
  type FallingStarField,
} from "../utils/fallingStars";

const props = defineProps<{
  photos: string[];
  selectedIndex: number;
}>();
const emit = defineEmits<{ memorySelected: [index: number] }>();
const host = ref<HTMLDivElement | null>(null);
const status = ref("Loading your framed memories…");
let loadedPhotos = 0;

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let frameId = 0;
let resizeObserver: ResizeObserver | null = null;
let controls: OrbitControls | null = null;
let environmentMap: THREE.Texture | null = null;
let environmentTarget: THREE.WebGLRenderTarget | null = null;
let photoCards: THREE.Group[] = [];
let photoTextures: THREE.Texture[] = [];
let fallingStars: FallingStarField | null = null;
let lastFrame = 0;
let disposed = false;
let pointerDown: { x: number; y: number } | null = null;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let startedAt = 0;

function createArch() {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: 0xf0cd88,
    metalness: 0.35,
    roughness: 0.28,
    emissive: 0xa66c39,
    emissiveIntensity: 0.25,
  });

  for (const inset of [0, 0.13, 0.4]) {
    const radius = 2.3 - inset;
    const archPath = new THREE.CurvePath<THREE.Vector3>();
    archPath.add(
      new THREE.LineCurve3(
        new THREE.Vector3(-radius, -1.6, -1),
        new THREE.Vector3(-radius, 0.2, -1),
      ),
    );
    archPath.add(
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-radius, 0.2, -1),
        new THREE.Vector3(-radius, 1.1, -1),
        new THREE.Vector3(0, 2.1 - inset, -1),
      ),
    );
    archPath.add(
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 2.1 - inset, -1),
        new THREE.Vector3(radius, 1.1, -1),
        new THREE.Vector3(radius, 0.2, -1),
      ),
    );
    archPath.add(
      new THREE.LineCurve3(
        new THREE.Vector3(radius, 0.2, -1),
        new THREE.Vector3(radius, -1.6, -1),
      ),
    );
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          archPath,
          80,
          inset === 0 ? 0.065 : 0.022,
          8,
          false,
        ),
        gold,
      ),
    );
  }
  const rosetteShape = new THREE.Shape();
  for (let point = 0; point < 16; point++) {
    const radius = point % 2 === 0 ? 0.19 : 0.085;
    const angle = (point / 16) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) rosetteShape.moveTo(x, y);
    else rosetteShape.lineTo(x, y);
  }
  rosetteShape.closePath();
  const rosetteGeometry = new THREE.ShapeGeometry(rosetteShape);
  for (const x of [-2.46, 2.46]) {
    const rosette = new THREE.Mesh(rosetteGeometry, gold);
    rosette.position.set(x, 0.82, -0.7);
    group.add(rosette);
  }

  const crescentShape = new THREE.Shape();
  crescentShape.moveTo(0, 0.3);
  crescentShape.absarc(0, 0, 0.3, Math.PI / 2, Math.PI * 1.5, false);
  crescentShape.bezierCurveTo(-0.18, -0.16, -0.18, 0.16, 0, 0.3);
  const crescent = new THREE.Mesh(
    new THREE.ExtrudeGeometry(crescentShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.01,
      bevelSegments: 2,
    }),
    gold,
  );
  crescent.position.set(1.8, 1.5, -1.1);
  crescent.rotation.z = -0.3;
  group.add(crescent);
  return group;
}

function makePhotoCard(index: number) {
  const group = new THREE.Group();
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(1.82, 2.18, 0.12),
    new THREE.MeshPhysicalMaterial({
      color: 0xe9d2b6,
      roughness: 0.38,
      metalness: 0.12,
      clearcoat: 0.5,
    }),
  );
  const photoMount = new THREE.Mesh(
    new THREE.PlaneGeometry(1.68, 1.88),
    new THREE.MeshStandardMaterial({
      color: index % 2 ? 0xf4dce6 : 0xf9e9cf,
      roughness: 0.8,
    }),
  );
  photoMount.position.z = 0.062;
  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xcaa45f,
    metalness: 0.68,
    roughness: 0.25,
    clearcoat: 0.5,
  });
  const rails = [
    new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.045, 0.045), gold),
    new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.045, 0.045), gold),
    new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.94, 0.045), gold),
    new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.94, 0.045), gold),
  ];
  rails[0].position.y = 0.99;
  rails[1].position.y = -0.99;
  rails[2].position.x = -0.86;
  rails[3].position.x = 0.86;
  rails.forEach((rail) => {
    rail.position.z = 0.09;
    group.add(rail);
  });
  const foot = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 0.48), gold);
  foot.position.set(0, -1.16, -0.06);
  const support = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.75, 0.08), gold);
  support.position.set(0, -0.22, -0.25);
  support.rotation.x = -0.18;
  group.add(backing, photoMount, foot, support);
  group.position.set(
    (index - (props.photos.length - 1) / 2) * 1.55,
    index % 2 ? 0.14 : -0.08,
    0,
  );
  group.rotation.z = (index % 2 ? 1 : -1) * 0.045;
  group.userData.memoryIndex = index;

  const loader = new THREE.TextureLoader();
  loader.load(
    props.photos[index],
    (texture) => {
      if (disposed) {
        texture.dispose();
        return;
      }
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer?.capabilities.getMaxAnisotropy() ?? 1;
      photoTextures.push(texture);
      loadedPhotos++;
      if (loadedPhotos === props.photos.length) status.value = "";
      const photoMaterial = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.78,
        metalness: 0,
      });
      const photo = new THREE.Mesh(
        new THREE.PlaneGeometry(
          Math.min(1.62, (1.82 * texture.image.width) / texture.image.height),
          Math.min(1.82, (1.62 * texture.image.height) / texture.image.width),
        ),
        photoMaterial,
      );
      photo.position.z = 0.071;
      photo.castShadow = true;
      photo.receiveShadow = true;
      photo.userData.memoryIndex = index;
      group.add(photo);
      if (scene && camera) renderer?.render(scene, camera);
    },
    undefined,
    () => {
      status.value =
        "A photo could not load. You can still select the memories below.";
    },
  );
  return group;
}

function clearScene() {
  if (!scene) return;
  while (scene.children.length) {
    const child = scene.children[0];
    scene.remove(child);
    child.traverse((object) => {
      if (
        object instanceof THREE.DirectionalLight ||
        object instanceof THREE.SpotLight
      )
        object.shadow.dispose();
      if (!(object instanceof THREE.Mesh)) return;
      if (object instanceof THREE.InstancedMesh) object.dispose();
      object.geometry.dispose();
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.forEach((material) => material.dispose());
    });
  }
  photoTextures.forEach((texture) => texture.dispose());
  photoTextures = [];
  photoCards = [];
}

function buildScene() {
  if (!scene) return;
  clearScene();
  scene.background = new THREE.Color("#251724");
  scene.fog = new THREE.Fog("#251724", 13, 26);

  const ambient = new THREE.HemisphereLight(0xffead9, 0x351b38, 1.5);
  const keyLight = new THREE.DirectionalLight(0xffead1, 3.2);
  keyLight.position.set(-3.5, 4.5, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 18;
  const moonGlow = new THREE.PointLight(0xffdca2, 28, 12);
  moonGlow.position.set(2.5, 2.5, 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({
      color: "#140e17",
      roughness: 0.7,
      metalness: 0,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.6;
  floor.receiveShadow = true;
  scene.add(ambient, keyLight, moonGlow, floor);

  scene.add(createArch());
  photoCards = props.photos.map((_, index) => makePhotoCard(index));
  photoCards.forEach((card) => {
    card.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    scene?.add(card);
  });

  fallingStars = createFallingStars(10, 6.4, 2.8, -2.4, 0.1, -2.2);
  scene.add(fallingStars.trails, fallingStars.mesh);
}

function updateSize() {
  if (!host.value || !renderer || !camera) return;
  const width = Math.max(host.value.clientWidth, 1);
  const height = Math.max(host.value.clientHeight, 1);
  camera.aspect = width / height;
  camera.position.y = width < 560 ? 0.18 : 0.28;
  camera.position.z = width < 560 ? 5.2 : 7;
  camera.updateProjectionMatrix();
  controls?.update();
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, width < 560 ? 1.4 : 1.75),
  );
  renderer.setSize(width, height, false);
  layoutPhotoCards(width);
  renderer.render(scene!, camera);
}

function layoutPhotoCards(
  width = host.value?.clientWidth ?? window.innerWidth,
) {
  const isMobile = width < 560;
  photoCards.forEach((card, index) => {
    if (!isMobile) {
      card.position.x = (index - (photoCards.length - 1) / 2) * 2.05;
      card.userData.relativeIndex = index - props.selectedIndex;
      card.userData.baseY = index % 2 ? 0.14 : -0.08;
      if (reduceMotion.matches) {
        card.position.y = card.userData.baseY;
        card.position.z = index === props.selectedIndex ? 0.24 : 0;
        card.scale.setScalar(index === props.selectedIndex ? 1.22 : 0.82);
      }
      return;
    }

    const relativeIndex =
      ((index - props.selectedIndex + photoCards.length * 1.5) %
        photoCards.length) -
      photoCards.length / 2;
    const farSide = Math.abs(relativeIndex) === photoCards.length / 2;
    card.position.x = relativeIndex * (farSide ? 3.7 : 1.48);
    card.userData.relativeIndex = relativeIndex;
    card.userData.baseY = relativeIndex === 0 ? 0 : farSide ? -0.18 : 0.12;
    card.rotation.y =
      relativeIndex === 0 ? 0 : Math.sign(relativeIndex) * -0.12;
    if (reduceMotion.matches) {
      card.position.y = card.userData.baseY;
      card.position.z = relativeIndex === 0 ? 0.24 : 0;
      card.scale.setScalar(relativeIndex === 0 ? 1.02 : farSide ? 0.34 : 0.56);
    }
  });
}

function onPointerUp(event: PointerEvent) {
  if (!host.value || !camera || !pointerDown) return;
  if (
    pointerDown &&
    Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 8
  ) {
    pointerDown = null;
    return;
  }
  pointerDown = null;
  const bounds = host.value.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(photoCards, true);
  if (!intersections.length) return;
  let object: THREE.Object3D | null = intersections[0].object;
  while (object && object.userData.memoryIndex === undefined)
    object = object.parent;
  const index = object?.userData.memoryIndex;
  if (typeof index === "number") emit("memorySelected", index);
}

function animate(timestamp: number) {
  if (reduceMotion.matches) return;
  frameId = requestAnimationFrame(animate);
  if (timestamp - lastFrame < 16) return;
  const delta = Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  const elapsed = (timestamp - startedAt) / 1000;
  const easing = 1 - Math.exp(-9 * delta);
  photoCards.forEach((card, index) => {
    const active = index === props.selectedIndex;
    const isMobile = window.innerWidth < 560;
    const isFarSide =
      Math.abs(card.userData.relativeIndex) === photoCards.length / 2;
    const targetScale = active
      ? isMobile
        ? 1.02
        : 1.22
      : isMobile
        ? isFarSide
          ? 0.34
          : 0.56
        : 0.82;
    const targetY = card.userData.baseY as number;
    card.position.y += (targetY - card.position.y) * easing;
    card.position.z += ((active ? 0.24 : 0) - card.position.z) * easing;
    const scale = card.scale.x + (targetScale - card.scale.x) * easing;
    card.scale.setScalar(scale);
  });
  if (fallingStars) animateFallingStars(fallingStars, delta, elapsed);
  controls?.update();
  renderer?.render(scene!, camera!);
}

function updateMotion() {
  cancelAnimationFrame(frameId);
  if (controls) controls.enableDamping = !reduceMotion.matches;
  if (reduceMotion.matches) {
    layoutPhotoCards();
    renderStill();
  } else {
    startedAt = performance.now();
    frameId = requestAnimationFrame(animate);
  }
}
function renderStill() {
  if (scene && camera) renderer?.render(scene, camera);
}

onMounted(() => {
  disposed = false;
  if (!host.value) return;
  if (!("WebGLRenderingContext" in window)) {
    status.value = "3D is unavailable. Enjoy the photo cards below.";
    return;
  }
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: false,
      antialias: window.innerWidth > 600,
      powerPreference: "low-power",
    });
  } catch {
    status.value = "3D is unavailable. Enjoy the photo cards below.";
    host.value.classList.add("webgl-unavailable");
    return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor("#fff8f8");
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.value.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(0, 0, 8.6);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  environmentTarget = pmrem.fromScene(room);
  environmentMap = environmentTarget.texture;
  scene.environment = environmentMap;
  room.dispose();
  pmrem.dispose();
  buildScene();
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.42;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.enableDamping = !reduceMotion.matches;
  controls.addEventListener("change", () => {
    if (reduceMotion.matches) renderStill();
  });
  reduceMotion.addEventListener("change", updateMotion);
  renderer.domElement.style.touchAction = "pan-y";
  updateSize();
  resizeObserver = new ResizeObserver(updateSize);
  resizeObserver.observe(host.value);
  renderer.domElement.addEventListener("pointerdown", (event) => {
    pointerDown = { x: event.clientX, y: event.clientY };
  });
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", () => {
    pointerDown = null;
  });
  startedAt = performance.now();
  if (!reduceMotion.matches) frameId = requestAnimationFrame(animate);
});

watch(
  () => props.selectedIndex,
  () => {
    layoutPhotoCards();
    if (renderer && scene && camera) renderer.render(scene, camera);
  },
);

onBeforeUnmount(() => {
  disposed = true;
  cancelAnimationFrame(frameId);
  reduceMotion.removeEventListener("change", updateMotion);
  resizeObserver?.disconnect();
  controls?.dispose();
  renderer?.domElement.removeEventListener("pointerup", onPointerUp);
  clearScene();
  environmentTarget?.dispose();
  renderer?.dispose();
  renderer?.domElement.remove();
  renderer = null;
});
</script>

<template>
  <div ref="host" class="three-gallery">
    <p v-if="status" class="scene-status gallery-status" role="status">
      {{ status }}
    </p>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  h,
  nextTick,
  onBeforeUnmount,
  ref,
} from "vue";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Images,
  LetterText,
  Sparkles,
  Moon,
  Wind,
} from "lucide-vue-next";
import { birthdayContent } from "./content/birthday";
import { createMicrophoneListener } from "./utils/microphone";

const sceneLoading = {
  render: () =>
    h(
      "p",
      { class: "scene-status", role: "status" },
      "Preparing your keepsake…",
    ),
};
const sceneError = {
  render: () =>
    h(
      "p",
      { class: "scene-status", role: "status" },
      "The 3D scene could not load. You can continue using the buttons below.",
    ),
};
const BirthdayCake = defineAsyncComponent({
  loader: () => import("./components/BirthdayCake.vue"),
  loadingComponent: sceneLoading,
  errorComponent: sceneError,
  timeout: 20000,
});
const ThreeScene = defineAsyncComponent({
  loader: () => import("./components/ThreeScene.vue"),
  loadingComponent: sceneLoading,
  errorComponent: sceneError,
  timeout: 20000,
});
const BirthdayEnvelope = defineAsyncComponent({
  loader: () => import("./components/BirthdayEnvelope.vue"),
  loadingComponent: sceneLoading,
  errorComponent: sceneError,
  timeout: 20000,
});
const LanternGarden = defineAsyncComponent({
  loader: () => import("./components/LanternGarden.vue"),
  loadingComponent: sceneLoading,
  errorComponent: sceneError,
  timeout: 20000,
});
const currentScene = ref(0);
const selectedLantern = ref<number | null>(null);
const selectedMemoryIndex = ref(0);
const cakeBlownOut = ref(false);
const microphoneMessage = ref("");
const letterOpen = ref(false);
const revealedWish = ref<number | null>(null);
const moonTouched = ref(false);
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const prefersReducedMotion = ref(motionPreference.matches);
const updateMotionPreference = () => {
  prefersReducedMotion.value = motionPreference.matches;
};
motionPreference.addEventListener("change", updateMotionPreference);
const microphone = createMicrophoneListener(blowOutCandles, (message) => {
  microphoneMessage.value = message;
});
const failedPhotos = ref(new Set<string>());
function photoFailed(src: string) {
  failedPhotos.value.add(src);
}
function openLetter() {
  letterOpen.value = true;
  nextTick(() =>
    document.querySelector<HTMLElement>(".letter-scroll")?.focus(),
  );
}
const stopWhenHidden = () => {
  if (document.hidden) microphone.stop();
};
document.addEventListener("visibilitychange", stopWhenHidden);

const sceneNames = [
  "An invitation",
  "Make a wish",
  "Little lights",
  "Our memories",
  "For your heart",
  "My duas for you",
  "Always, you",
];
const journeyStops = [
  { title: "Home", icon: Moon, scene: 0 },
  { title: "Memories", icon: Images, scene: 2 },
  { title: "Letter", icon: LetterText, scene: 4 },
  { title: "Wishes", icon: Heart, scene: 5 },
];

const activeStopIndex = computed(() =>
  Math.max(
    journeyStops.filter((stop) => stop.scene <= currentScene.value).length - 1,
    0,
  ),
);

const lanternMessages = computed(() => birthdayContent.lanterns);
const galleryPhotos = computed(() =>
  birthdayContent.memories.flatMap((memory) =>
    memory.src ? [memory.src] : [],
  ),
);

function goToScene(index: number) {
  if (index < 0 || index >= sceneNames.length) return;
  microphone.stop();
  microphoneMessage.value = "";
  currentScene.value = index;
  selectedLantern.value = null;
  nextTick(() =>
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion.value ? "auto" : "smooth",
    }),
  );
}

function toggleLantern(index: number) {
  selectedLantern.value = selectedLantern.value === index ? null : index;
  if (selectedLantern.value !== null) {
    nextTick(() =>
      document.querySelector(".message-card")?.scrollIntoView({
        block: "center",
        behavior: prefersReducedMotion.value ? "auto" : "smooth",
      }),
    );
  }
}

function selectMemory(index: number) {
  selectedMemoryIndex.value = index;
}

function blowOutCandles() {
  if (cakeBlownOut.value) return;
  cakeBlownOut.value = true;
  microphoneMessage.value =
    "Wish made! May this year bring you joy and barakah.";
  microphone.stop();
}

function listenForBlow() {
  if (!cakeBlownOut.value) void microphone.start();
}

onBeforeUnmount(() => {
  microphone.stop();
  motionPreference.removeEventListener("change", updateMotionPreference);
  document.removeEventListener("visibilitychange", stopWhenHidden);
});
</script>

<template>
  <main
    class="experience"
    :class="{
      'reduced-motion': prefersReducedMotion,
      'is-welcome': currentScene === 0,
    }"
  >
    <div class="islamic-pattern" aria-hidden="true"></div>
    <div class="app-shell">
      <header class="topbar">
        <div class="channel-heading">
          <button
            v-if="currentScene > 0"
            class="back-button"
            type="button"
            aria-label="Previous scene"
            @click="goToScene(currentScene - 1)"
          >
            <ArrowLeft :size="18" />
          </button>
          <div class="brand">
            <span class="brand-mark" aria-hidden="true">F</span>
            <div>
              <p>A birthday, just for you</p>
              <h2>{{ sceneNames[currentScene] }}</h2>
            </div>
          </div>
        </div>
        <div
          class="journey-progress"
          :aria-label="`Part ${currentScene + 1} of ${sceneNames.length}`"
        >
          <span>{{ String(currentScene + 1).padStart(2, "0") }}</span><i
            ><b
              :style="{
                width: `${((currentScene + 1) / sceneNames.length) * 100}%`,
              }"
            ></b></i
          ><span>07</span>
        </div>
        <button
          class="crescent-moon"
          type="button"
          aria-label="Make a moonlit wish"
          :aria-expanded="moonTouched"
          @click="moonTouched = !moonTouched"
        >
          <Moon :size="18" /><span v-if="moonTouched" class="moon-wish"
            >May Allah fill your heart with peace and your days with
            light.</span
          >
        </button>
      </header>
      <div class="scene-viewport">
        <Transition name="scene" mode="out-in">
          <section
            v-if="currentScene === 0"
            class="scene entrance"
            aria-labelledby="entrance-title"
          >
            <div class="welcome-card">
              <div class="portal-art" aria-hidden="true">
                <svg viewBox="0 0 440 800" fill="none">
                  <defs>
                    <radialGradient id="portalGlow">
                      <stop stop-color="#bd6c86" stop-opacity=".3" />
                      <stop offset="1" stop-color="#bd6c86" stop-opacity="0" />
                    </radialGradient>
                    <linearGradient
                      id="archGold"
                      x1="0"
                      y1="0"
                      x2="440"
                      y2="560"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stop-color="#826345" />
                      <stop offset=".45" stop-color="#eed7a3" />
                      <stop offset="1" stop-color="#826345" />
                    </linearGradient>
                  </defs>
                  <ellipse
                    cx="220"
                    cy="400"
                    rx="205"
                    ry="380"
                    fill="url(#portalGlow)"
                  />
                  <path
                    d="M40 785V240C40 150 142 85 220 18C298 85 400 150 400 240V785"
                    stroke="url(#archGold)"
                  />
                  <path
                    d="M53 785V243C53 158 148 99 220 35C292 99 387 158 387 243V785"
                    stroke="#d4b77b"
                    stroke-opacity=".28"
                  />
                  <path
                    d="M30 785V240C30 145 139 74 220 6C301 74 410 145 410 240V785"
                    stroke="#d4b77b"
                    stroke-opacity=".18"
                  />
                  <path
                    d="M230 99a29 29 0 1 0 19 47a28 28 0 0 1-19-47Z"
                    fill="#e2c38c"
                  />
                  <path
                    d="m134 159 3 8 8 3-8 3-3 8-3-8-8-3 8-3Zm164-34 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"
                    fill="#d4b77b"
                  />
                </svg>
              </div>
              <div class="welcome-copy">
                <p class="eyebrow">
                  <span></span> A little world, made for you <span></span>
                </p>
                <h1 id="entrance-title">
                  Some souls make<br />life more <em>beautiful.</em>
                </h1>
                <p class="recipient-name">
                  Faridah<span>this one is yours.</span>
                </p>
                <p class="welcome-description">
                  A few memories. A thousand little duas.<br />And a heart so
                  happy that you exist.
                </p>
                <button
                  class="primary-button"
                  type="button"
                  @click="goToScene(1)"
                >
                  Let's celebrate <ArrowRight :size="18" />
                </button>
                <div class="welcome-keepsake">
                  <div class="welcome-photo">
                    <img
                      v-if="
                        !failedPhotos.has(
                          '/photos/faridah/memory-by-the-water.jpeg',
                        )
                      "
                      src="/photos/faridah/memory-by-the-water.jpeg"
                      alt="Hamza and Faridah sharing a smile"
                      @error="
                        photoFailed('/photos/faridah/memory-by-the-water.jpeg')
                      "
                    /><span v-else class="photo-unavailable"
                      >Our little memory</span
                    >
                  </div>
                  <p>For my favorite person.<span>With love, Hamza</span></p>
                </div>
              </div>
              <p class="edition-note">
                A keepsake for your next beautiful chapter
              </p>
            </div>
          </section>
          <section
            v-else-if="currentScene === 1"
            class="scene birthday"
            aria-labelledby="birthday-title"
          >
            <article class="birthday-card">
              <div class="scene-heading">
                <p class="eyebrow">The world got a little brighter</p>
                <h1 id="birthday-title">
                  Happy Birthday,<br /><em>Faridah.</em>
                </h1>
                <p>
                  Close your eyes. Keep a little wish for yourself.<br />I
                  already made a thousand for you.
                </p>
              </div>
              <div class="cake-display">
                <BirthdayCake
                  class="birthday-cake"
                  :blown-out="cakeBlownOut"
                /><span class="object-label"
                  >Rose &amp; starlight · made just for you</span
                >
              </div>
              <p class="cake-hint">Swipe sideways to admire your cake</p>
              <div class="cake-controls">
                <button
                  class="primary-button cake-blow-button"
                  type="button"
                  :disabled="cakeBlownOut"
                  @click="listenForBlow"
                >
                  <Wind :size="18" />{{
                    cakeBlownOut ? "Wish made!" : "Blow out the candles"
                  }}</button
                ><button
                  v-if="!cakeBlownOut"
                  class="tap-blow-button"
                  type="button"
                  @click="blowOutCandles"
                >
                  Tap to blow instead
                </button>
                <p class="mic-note" aria-live="polite">
                  {{
                    microphoneMessage ||
                    "Microphone is optional. Your audio stays on your device."
                  }}
                </p>
              </div>
              <button class="bottom-button" type="button" @click="goToScene(2)">
                Continue to our memories <ArrowRight :size="18" />
              </button>
            </article>
          </section>
          <section
            v-else-if="currentScene === 2"
            class="scene lanterns"
            aria-labelledby="lanterns-title"
          >
            <div class="scene-heading">
              <p class="eyebrow">A garden of little lights</p>
              <h2 id="lanterns-title">You light up<br /><em>my world.</em></h2>
              <p>Each lantern holds something I adore about you.</p>
            </div>
            <LanternGarden
              :selected-index="selectedLantern"
              @selected="toggleLantern"
            />
            <div class="lantern-grid" aria-label="Memory lanterns">
              <button
                v-for="(lantern, index) in lanternMessages"
                :key="lantern.title"
                class="lantern-card"
                :class="{ active: selectedLantern === index }"
                type="button"
                :aria-expanded="selectedLantern === index"
                @click="toggleLantern(index)"
              >
                <span class="lantern-number">{{
                  String(index + 1).padStart(2, "0")
                }}</span><span>{{ lantern.title }}</span
                ><Sparkles :size="14" />
              </button>
            </div>
            <div class="message-card" aria-live="polite">
              <p>
                {{
                  selectedLantern === null
                    ? "Touch a lantern. There is a little note waiting inside."
                    : lanternMessages[selectedLantern]?.message
                }}
              </p>
            </div>
            <button class="bottom-button" type="button" @click="goToScene(3)">
              Visit our memories <ArrowRight :size="18" />
            </button>
          </section>
          <section
            v-else-if="currentScene === 3"
            class="scene memories"
            aria-labelledby="memories-title"
          >
            <div class="scene-heading">
              <p class="eyebrow">The moments I keep</p>
              <h2 id="memories-title">
                Little moments.<br /><em>Everything to me.</em>
              </h2>
              <p>If I could frame a feeling, it would look like this.</p>
            </div>
            <ThreeScene
              class="memory-stage"
              :photos="galleryPhotos"
              :selected-index="selectedMemoryIndex"
              @memory-selected="selectMemory"
            />
            <p class="gallery-hint">
              Swipe to look around · touch a photograph
            </p>
            <div class="selected-memory" aria-live="polite">
              <Heart :size="14" /><span>{{
                birthdayContent.memories[selectedMemoryIndex]?.caption
              }}</span>
            </div>
            <div class="memory-grid">
              <button
                v-for="(memory, index) in birthdayContent.memories"
                :key="memory.caption"
                class="memory-card"
                :class="{ selected: selectedMemoryIndex === index }"
                type="button"
                :aria-label="`${memory.caption}, select photo`"
                :aria-pressed="selectedMemoryIndex === index"
                @click="selectMemory(index)"
              >
                <div class="photo-frame">
                  <img
                    v-if="memory.src && !failedPhotos.has(memory.src)"
                    :src="memory.src"
                    :alt="memory.alt"
                    loading="lazy"
                    @error="photoFailed(memory.src)"
                  />
                  <div
                    v-else
                    class="photo-placeholder"
                    role="img"
                    :aria-label="`${memory.alt} — photo unavailable`"
                  >
                    <span>A memory to keep</span>
                  </div>
                </div>
                <p>{{ memory.caption }}</p>
              </button>
            </div>
            <button class="bottom-button" type="button" @click="goToScene(4)">
              Open my letter <ArrowRight :size="18" />
            </button>
          </section>
          <section
            v-else-if="currentScene === 4"
            class="scene letter"
            aria-label="A birthday letter"
          >
            <div v-if="!letterOpen" class="envelope-wrap">
              <div class="scene-heading">
                <p class="eyebrow">Some things deserve to be written</p>
                <h2>For your heart,<br /><em>from mine.</em></h2>
                <p>A little note, with all the words I mean.</p>
              </div>
              <BirthdayEnvelope @opened="openLetter" /><button
                class="text-button"
                type="button"
                @click="openLetter"
              >
                Read your note · skip animation <ArrowRight :size="16" />
              </button>
            </div>
            <article v-else class="letter-card">
              <div class="letter-heading">
                <p class="eyebrow">To my dearest Faridah</p>
                <h2 id="letter-title">
                  You, in every<br /><em>beautiful chapter.</em>
                </h2>
                <span class="letter-ornament" aria-hidden="true">✧</span>
              </div>
              <div
                class="letter-scroll"
                tabindex="0"
                aria-label="Birthday letter"
              >
                <p>{{ birthdayContent.personalLetter }}</p>
              </div>
              <button class="bottom-button" type="button" @click="goToScene(5)">
                Read the wishes <ArrowRight :size="18" />
              </button>
            </article>
          </section>
          <section
            v-else-if="currentScene === 5"
            class="scene wishes"
            aria-labelledby="wishes-title"
          >
            <div class="scene-heading">
              <p class="eyebrow">For this year, and every year</p>
              <h2 id="wishes-title">You are in<br /><em>my duas.</em></h2>
              <p>Beautiful things I pray find their way to you.</p>
            </div>
            <div class="wish-grid">
              <button
                v-for="(wish, index) in birthdayContent.wishes"
                :key="wish.title"
                class="wish-card"
                :class="{ active: revealedWish === index }"
                type="button"
                :aria-expanded="revealedWish === index"
                @click="revealedWish = revealedWish === index ? null : index"
              >
                <span class="wish-number">{{
                  String(index + 1).padStart(2, "0")
                }}</span><span class="wish-title">{{ wish.title }}</span
                ><span class="wish-symbol" aria-hidden="true">✧</span
                ><span v-if="revealedWish === index" class="wish-copy">{{
                  wish.message
                }}</span>
              </button>
            </div>
            <p class="from-hamza">With love in my heart, and duas for yours.</p>
            <button class="bottom-button" type="button" @click="goToScene(6)">
              One last moment <ArrowRight :size="18" />
            </button>
          </section>
          <section
            v-else-if="currentScene === 6"
            class="scene finale"
            aria-labelledby="finale-title"
          >
            <div class="finale-card">
              <div class="finale-photo">
                <img
                  v-if="
                    !failedPhotos.has(
                      '/photos/faridah/memory-together-sepia.jpeg',
                    )
                  "
                  src="/photos/faridah/memory-together-sepia.jpeg"
                  alt="Hamza and Faridah together"
                  @error="
                    photoFailed('/photos/faridah/memory-together-sepia.jpeg')
                  "
                />
              </div>
              <div class="finale-overlay">
                <p class="eyebrow">Of all the beautiful things</p>
                <h1 id="finale-title">
                  I'm so glad<br /><em>there is you.</em>
                </h1>
                <p>
                  May Allah protect your smile, ease your heart,<br />and make
                  this next chapter your most beautiful yet.
                </p>
                <span class="signature"
                  >Happy birthday, my favorite person.<b
                    >With love, {{ birthdayContent.senderName }}</b
                  ></span
                ><button
                  class="primary-button"
                  type="button"
                  @click="goToScene(0)"
                >
                  Revisit the celebration <ArrowRight :size="18" />
                </button>
              </div>
            </div>
          </section>
        </Transition>
      </div>
      <footer class="page-signature">
        Made with love <span>✧</span> Only for Faridah
      </footer>
    </div>
    <aside class="sidebar" aria-label="Journey chapters">
      <nav class="channel-nav" aria-label="Birthday journey">
        <button
          v-for="(stop, index) in journeyStops"
          :key="stop.title"
          class="channel-button"
          :class="{ active: activeStopIndex === index }"
          type="button"
          :aria-label="stop.title"
          :aria-current="activeStopIndex === index ? 'step' : undefined"
          @click="goToScene(stop.scene)"
        >
          <component :is="stop.icon" :size="18" /><span>{{ stop.title }}</span>
        </button>
      </nav>
    </aside>
  </main>
</template>

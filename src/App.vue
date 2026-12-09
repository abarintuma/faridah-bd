<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, ref } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Images,
  LetterText,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-vue-next'
import { birthdayContent } from './content/birthday'

const BirthdayCake = defineAsyncComponent(() => import('./components/BirthdayCake.vue'))
const ThreeScene = defineAsyncComponent(() => import('./components/ThreeScene.vue'))
const currentScene = ref(0)
const selectedLantern = ref<number | null>(null)
const selectedMemoryIndex = ref(0)
const cakeBlownOut = ref(false)
const microphoneMessage = ref('')
const letterOpen = ref(false)
const revealedWish = ref<number | null>(null)
const moonTouched = ref(false)
const starBursts = ref<Array<{ id: number; x: number; y: number }>>([])
let burstId = 0
let microphoneStream: MediaStream | null = null
let microphoneContext: AudioContext | null = null
let microphoneFrame = 0
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const sceneNames = [
  'welcome',
  'birthday',
  'memories',
  'gallery',
  'letter',
  'wishes',
  'goodnight',
]
const journeyStops = [
  { title: 'Home', icon: Sun, scene: 0 },
  { title: 'Memories', icon: Images, scene: 2 },
  { title: 'Letter', icon: LetterText, scene: 4 },
  { title: 'Wishes', icon: Heart, scene: 5 },
]

const activeStopIndex = computed(() =>
  Math.max(journeyStops.filter((stop) => stop.scene <= currentScene.value).length - 1, 0),
)

const lanternMessages = computed(() => birthdayContent.lanterns)
const galleryPhotos = computed(() =>
  birthdayContent.memories.flatMap((memory) => (memory.src ? [memory.src] : [])),
)

function goToScene(index: number) {
  if (index < 0 || index >= sceneNames.length) return
  currentScene.value = index
  selectedLantern.value = null
  nextTick(() => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' }))
}

function toggleLantern(index: number) {
  selectedLantern.value = selectedLantern.value === index ? null : index
}

function selectMemory(index: number) {
  selectedMemoryIndex.value = index
}

function stopMicrophone() {
  cancelAnimationFrame(microphoneFrame)
  microphoneStream?.getTracks().forEach((track) => track.stop())
  microphoneStream = null
  if (microphoneContext && microphoneContext.state !== 'closed') {
    void microphoneContext.close()
  }
  microphoneContext = null
}

function blowOutCandles() {
  if (cakeBlownOut.value) return
  cakeBlownOut.value = true
  microphoneMessage.value = 'Wish made! May this year bring you joy and barakah.'
  stopMicrophone()
}

async function listenForBlow() {
  if (cakeBlownOut.value) return
  if (!navigator.mediaDevices?.getUserMedia) {
    microphoneMessage.value = 'Microphone is unavailable here. You can tap the button below instead.'
    return
  }

  try {
    microphoneMessage.value = 'Allow microphone access, then blow gently toward your phone.'
    microphoneStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    })
    microphoneContext = new AudioContext()
    await microphoneContext.resume()
    const source = microphoneContext.createMediaStreamSource(microphoneStream)
    const analyser = microphoneContext.createAnalyser()
    analyser.fftSize = 512
    source.connect(analyser)
    const samples = new Uint8Array(analyser.fftSize)
    const startedAt = performance.now()
    let ambientSamples: number[] = []

    const listen = () => {
      if (!microphoneContext || cakeBlownOut.value) return
      analyser.getByteTimeDomainData(samples)
      const rms =
        Math.sqrt(samples.reduce((sum, sample) => sum + (sample - 128) ** 2, 0) / samples.length) /
        128
      const elapsed = performance.now() - startedAt

      if (elapsed < 500) ambientSamples.push(rms)
      else {
        const ambient = ambientSamples.reduce((sum, sample) => sum + sample, 0) / Math.max(ambientSamples.length, 1)
        if (rms > Math.max(0.13, ambient * 2.4)) {
          blowOutCandles()
          return
        }
        if (elapsed > 12000) {
          microphoneMessage.value = 'No breath detected. Try again or tap to blow out the candles.'
          stopMicrophone()
          return
        }
      }
      microphoneFrame = requestAnimationFrame(listen)
    }

    microphoneFrame = requestAnimationFrame(listen)
  } catch (error) {
    stopMicrophone()
    const detail = error instanceof Error ? error.message : 'Microphone access was not available.'
    microphoneMessage.value = `${detail} You can still tap to blow out the candles.`
  }
}

function createStarBurst(event: MouseEvent) {
  const id = ++burstId
  starBursts.value = [
    ...starBursts.value.slice(-5),
    { id, x: event.clientX, y: event.clientY },
  ]
  window.setTimeout(() => {
    starBursts.value = starBursts.value.filter((burst) => burst.id !== id)
  }, 1100)
}

onBeforeUnmount(stopMicrophone)
</script>

<template>
  <main
    class="experience"
    :class="{ 'reduced-motion': prefersReducedMotion }"
  >
    <div class="islamic-pattern" aria-hidden="true"></div>
    <div v-for="burst in starBursts" :key="burst.id" class="star-burst" :style="{ left: `${burst.x}px`, top: `${burst.y}px` }" aria-hidden="true">
      <i v-for="index in 7" :key="index" :style="{ '--burst-index': index }"></i>
    </div>
    <button
      class="crescent-moon"
      :class="{ touched: moonTouched }"
      type="button"
      aria-label="Make a moonlit wish"
      @pointerdown.stop
      @click="moonTouched = !moonTouched"
    >
      <span class="crescent" aria-hidden="true"></span>
      <span v-if="moonTouched" class="moon-wish">May your wishes find their way.</span>
    </button>
    <aside class="sidebar" aria-label="Journey channels">
      <button class="workspace-mark" type="button" aria-label="Faridah birthday home" @click="goToScene(0)">F</button>
      <nav class="channel-nav" aria-label="Birthday journey">
        <button
          v-for="(stop, index) in journeyStops"
          :key="stop.title"
          class="channel-button"
          :class="{ active: activeStopIndex === index }"
          type="button"
          :aria-label="stop.title"
          @click="goToScene(stop.scene)"
        >
          <component :is="stop.icon" :size="20" />
          <span>{{ stop.title }}</span>
        </button>
      </nav>
      <button class="profile" type="button" aria-label="Birthday profile" @click="goToScene(0)">
        <span>F</span>
        <i></i>
      </button>
    </aside>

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
          <div>
            <p>A little birthday journal from {{ birthdayContent.senderName }}</p>
            <h2># {{ sceneNames[currentScene] }}</h2>
          </div>
        </div>
        <div class="journey-progress" :aria-label="`Part ${currentScene + 1} of ${sceneNames.length}`">
          <span>{{ String(currentScene + 1).padStart(2, '0') }}</span>
          <i><b :style="{ width: `${((currentScene + 1) / sceneNames.length) * 100}%` }"></b></i>
          <span>{{ String(sceneNames.length).padStart(2, '0') }}</span>
        </div>
      </header>

      <div class="scene-viewport">
        <Transition name="scene" mode="out-in">
    <section
      v-if="currentScene === 0"
      class="scene entrance"
      aria-labelledby="entrance-title"
    >
      <div class="welcome-card">
        <div class="welcome-photo">
          <img src="/photos/faridah/memory-by-the-water.jpeg" alt="Hamza and Faridah sharing a smile" />
          <span class="photo-badge"><Sparkles :size="14" /> A little something</span>
        </div>
        <div class="welcome-copy">
          <p class="eyebrow">A birthday note for Faridah</p>
          <h1 id="entrance-title">Life is brighter with a friend like you.</h1>
          <p>I made this little journal to celebrate our friendship, the memories we share, and all the good I pray comes your way.</p>
          <button class="primary-button" type="button" @click="createStarBurst($event); goToScene(1)">
            Let's celebrate
            <ArrowRight :size="19" />
          </button>
        </div>
      </div>
    </section>

    <section v-else-if="currentScene === 1" class="scene birthday" aria-labelledby="birthday-title">
      <article class="birthday-card">
        <div class="birthday-copy">
          <p class="eyebrow">Today we celebrate you, my friend</p>
          <h1 id="birthday-title">Happy Birthday, <em>Faridah!</em></h1>
          <p>Another year of your kindness, courage, and laughter. Make a wish, then let me celebrate you properly.</p>
          <BirthdayCake class="birthday-cake" :blown-out="cakeBlownOut" />
          <p class="cake-hint">Swipe sideways to turn the cake.</p>
          <div class="cake-controls">
            <button
              class="primary-button cake-blow-button"
              type="button"
              :disabled="cakeBlownOut"
              @click="listenForBlow"
            >
              <Wind :size="18" />
              {{ cakeBlownOut ? 'Wish made!' : 'Blow out the candles' }}
            </button>
            <button
              v-if="!cakeBlownOut"
              class="tap-blow-button"
              type="button"
              @click="blowOutCandles"
            >
              Tap to blow instead
            </button>
            <p class="mic-note" aria-live="polite">
              {{ microphoneMessage || 'The mic is only used to detect a breath; no audio is recorded or sent.' }}
            </p>
          </div>
          <div class="birthday-actions">
            <button class="primary-button" type="button" @click="goToScene(2)">
              Continue to our memories
              <ArrowRight :size="19" />
            </button>
          </div>
        </div>
      </article>
    </section>

    <section v-else-if="currentScene === 2" class="scene lanterns" aria-labelledby="lanterns-title">
      <div class="scene-heading">
        <p class="eyebrow">Lanterns of memories</p>
        <h2 id="lanterns-title">Tap a light</h2>
      </div>
      <div class="lantern-grid" role="list" aria-label="Memory lanterns">
        <button
          v-for="(lantern, index) in lanternMessages"
          :key="lantern.title"
          class="lantern-card"
          :class="{ active: selectedLantern === index }"
          role="listitem"
          type="button"
          :aria-expanded="selectedLantern === index"
          @click="toggleLantern(index)"
        >
          <span class="lantern-icon" aria-hidden="true"><span></span></span>
          <span class="lantern-label">{{ lantern.title }}</span>
        </button>
      </div>
      <div v-if="selectedLantern !== null" class="message-card" aria-live="polite">
        <p>{{ lanternMessages[selectedLantern].message }}</p>
      </div>
      <button class="bottom-button" type="button" @click="goToScene(3)">
        Visit our memories
        <ArrowRight :size="18" />
      </button>
    </section>

    <section v-else-if="currentScene === 3" class="scene memories" aria-labelledby="memories-title">
      <div class="scene-heading">
        <p class="eyebrow">A little album from Hamza</p>
        <h2 id="memories-title">My favorite memories of you</h2>
      </div>
      <ThreeScene
        class="memory-stage"
        :photos="galleryPhotos"
        :selected-index="selectedMemoryIndex"
        @memory-selected="selectMemory"
      />
      <p class="gallery-hint">Swipe to orbit; tap a photo to bring it forward.</p>
      <div class="selected-memory" aria-live="polite">
        <Heart :size="15" fill="currentColor" />
        <span>{{ birthdayContent.memories[selectedMemoryIndex]?.caption }}</span>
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
            <img v-if="memory.src" :src="memory.src" :alt="memory.alt" loading="lazy" />
            <div v-else class="photo-placeholder" aria-label="Photograph placeholder">
              <span>{{ String(index + 1).padStart(2, '0') }}</span>
            </div>
          </div>
          <p>{{ memory.caption }}</p>
        </button>
      </div>
      <button class="bottom-button" type="button" @click="goToScene(4)">
        Open my letter
        <ArrowRight :size="18" />
      </button>
    </section>

    <section v-else-if="currentScene === 4" class="scene letter" aria-labelledby="letter-title">
      <div v-if="!letterOpen" class="envelope-wrap">
        <p class="eyebrow">A note, sealed with friendship</p>
        <button class="envelope" type="button" :aria-expanded="letterOpen" @click="letterOpen = true">
        <span class="envelope-stamp" aria-hidden="true">✦</span>
        <span class="seal"><Sparkles :size="19" /></span>
        <span class="envelope-copy">For my friend, Faridah</span>
        <span class="envelope-sender">from Hamza, with duas</span>
        </button>
        <button class="text-button" type="button" @click="letterOpen = true">Unseal your birthday note</button>
      </div>
      <article v-else class="letter-card">
        <div class="letter-heading">
          <p class="eyebrow">To my friend, Faridah</p>
          <h2 id="letter-title">A note of gratitude</h2>
        </div>
        <div class="letter-scroll" tabindex="0" aria-label="Birthday letter">
          <p>{{ birthdayContent.personalLetter }}</p>
        </div>
        <button class="bottom-button" type="button" @click="goToScene(5)">
          Read the wishes
          <ArrowRight :size="18" />
        </button>
      </article>
    </section>

    <section v-else-if="currentScene === 5" class="scene wishes" aria-labelledby="wishes-title">
      <div class="scene-heading">
        <p class="eyebrow">Wishes and blessings</p>
        <h2 id="wishes-title">For every beautiful part of your life</h2>
        <p class="from-hamza">With care and duas, from {{ birthdayContent.senderName }}</p>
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
          <span class="wish-number">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="wish-title">{{ wish.title }}</span>
          <span v-if="revealedWish === index" class="wish-copy">{{ wish.message }}</span>
        </button>
      </div>
      <button class="bottom-button" type="button" @click="goToScene(6)">
        One last moment
        <ArrowRight :size="18" />
      </button>
    </section>

    <section v-else-if="currentScene === 6" class="scene finale" aria-labelledby="finale-title">
      <div class="finale-card">
        <img src="/photos/faridah/memory-together-sepia.jpeg" alt="Hamza and Faridah together" />
        <div class="finale-overlay">
          <p class="eyebrow">With friendship and duas</p>
          <h1 id="finale-title">May your light <em>always find you.</em></h1>
          <p>May Allah protect you, guide you, and keep every beautiful door open.</p>
          <span class="signature">Always cheering you on, <b>{{ birthdayContent.senderName }}</b></span>
          <button class="primary-button light" type="button" @click="goToScene(0)">
            Revisit the celebration
            <ArrowRight :size="19" />
          </button>
        </div>
      </div>
    </section>
        </Transition>
      </div>
    </div>
  </main>
</template>

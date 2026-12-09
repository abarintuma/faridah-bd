/** One local-only microphone session. Late permission results are released immediately. */
export function createMicrophoneListener(
  onBlow: () => void,
  onMessage: (message: string) => void,
) {
  let generation = 0;
  let pending = false;
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let frame = 0;

  function stop() {
    generation++;
    pending = false;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    if (context && context.state !== "closed") void context.close();
    context = null;
  }

  async function start() {
    if (pending || stream) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      onMessage("Microphone is unavailable here. You can tap to blow instead.");
      return;
    }
    const session = ++generation;
    pending = true;
    onMessage("Allow microphone access, then blow gently toward your phone.");
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      if (session !== generation) {
        acquired.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = acquired;
      context = new AudioContext();
      await context.resume();
      if (session !== generation) return;
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const startedAt = performance.now();
      const ambientSamples: number[] = [];
      onMessage("Listening for your breath. You can also tap to blow instead.");
      const listen = () => {
        if (session !== generation) return;
        analyser.getByteTimeDomainData(samples);
        const rms =
          Math.sqrt(
            samples.reduce((sum, sample) => sum + (sample - 128) ** 2, 0) /
              samples.length,
          ) / 128;
        const elapsed = performance.now() - startedAt;
        if (elapsed < 500) ambientSamples.push(rms);
        else {
          const ambient =
            ambientSamples.reduce((sum, sample) => sum + sample, 0) /
            Math.max(ambientSamples.length, 1);
          if (rms > Math.max(0.13, ambient * 2.4)) {
            stop();
            onBlow();
            return;
          }
          if (elapsed > 12000) {
            stop();
            onMessage(
              "No breath detected. Try again or tap to blow out the candles.",
            );
            return;
          }
        }
        frame = requestAnimationFrame(listen);
      };
      frame = requestAnimationFrame(listen);
    } catch {
      if (session !== generation) return;
      stop();
      onMessage(
        "Microphone access was not available. You can still tap to blow out the candles.",
      );
    } finally {
      if (session === generation) pending = false;
    }
  }
  return { start, stop };
}

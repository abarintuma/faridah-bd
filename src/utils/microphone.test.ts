import { afterEach, describe, expect, it, vi } from "vitest";
import { createMicrophoneListener } from "./microphone";

afterEach(() => vi.unstubAllGlobals());

describe("microphone lifetime", () => {
  it("releases a permission result arriving after navigation or tap-to-blow", async () => {
    let resolve!: (stream: MediaStream) => void;
    const getUserMedia = vi.fn(
      () =>
        new Promise<MediaStream>((done) => {
          resolve = done;
        }),
    );
    const stop = vi.fn();
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const onBlow = vi.fn();
    const onMessage = vi.fn();
    const listener = createMicrophoneListener(onBlow, onMessage);
    const first = listener.start();
    await listener.start();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    listener.stop();
    resolve({ getTracks: () => [{ stop }] } as unknown as MediaStream);
    await first;
    expect(stop).toHaveBeenCalledOnce();
    expect(onBlow).not.toHaveBeenCalled();
  });

  it("provides a tap fallback after denial and permits retry", async () => {
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: vi.fn().mockRejectedValue(new Error("denied")),
      },
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const message = vi.fn();
    const listener = createMicrophoneListener(vi.fn(), message);
    await listener.start();
    expect(message).toHaveBeenLastCalledWith(
      expect.stringContaining("tap to blow"),
    );
    await listener.start();
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(2);
  });

  it("stops active tracks and audio processing when the scene changes", async () => {
    const stop = vi.fn();
    const close = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(() => 7),
    );
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: vi
          .fn()
          .mockResolvedValue({ getTracks: () => [{ stop }] }),
      },
    });
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "running";
        resume = vi.fn().mockResolvedValue(undefined);
        close = close;
        createMediaStreamSource = () => ({ connect: vi.fn() });
        createAnalyser = () => ({ fftSize: 512 });
      },
    );
    const listener = createMicrophoneListener(vi.fn(), vi.fn());
    await listener.start();
    listener.stop();
    expect(stop).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    expect(cancelAnimationFrame).toHaveBeenCalledWith(7);
  });
});

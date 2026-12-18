// A browser without an output device can leave resume() pending indefinitely.
// Call it within the original gesture and let the caller retire a stuck context.
export async function resumeAudio(audio: AudioContext) {
  let timeout: number | undefined;
  try {
    await Promise.race([
      audio.resume(),
      new Promise<never>((_, reject) => {
        timeout = window.setTimeout(
          () => reject(new Error('Audio unavailable')),
          3000,
        );
      }),
    ]);
  } finally {
    window.clearTimeout(timeout);
  }
}

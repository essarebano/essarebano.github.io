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

// iPad and iPhone silence web audio in silent mode unless the page declares
// playback. Request it when a sound starts and release it when sound is muted.
const playing = new Set<string>();
export function claimPlayback(owner: string, on: boolean) {
  if (on) playing.add(owner);
  else playing.delete(owner);
  const session = (navigator as { audioSession?: { type: string } })
    .audioSession;
  if (session) session.type = playing.size ? 'playback' : 'auto';
}

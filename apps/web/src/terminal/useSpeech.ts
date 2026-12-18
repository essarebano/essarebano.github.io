import { useLayoutEffect, useRef, useState } from 'react';
import { resumeAudio } from '../resumeAudio';
import type { Playback } from './voice.worker';
import type { Mood } from './dialogue';

// Each reply owns its animation and source. Retiring it also invalidates a
// pending module load or AudioContext.resume().
export function useSpeech(active: boolean, reduced: boolean) {
  const revision = useRef(0);
  const context = useRef<AudioContext | null>(null);
  const playback = useRef<AbortController | null>(null);
  const [sound, setSound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [partial, setPartial] = useState<{ id: number; text: string } | null>(
    null,
  );
  const take = useRef(0);
  const cooldown = useRef(0);
  function stop() {
    revision.current++;
    playback.current?.abort();
    playback.current = null;
    setPartial(null);
  }
  function mute() {
    stop();
    const audio = context.current;
    context.current = null;
    if (audio) void audio.close().catch(() => {});
    setSound(false);
  }
  useLayoutEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      playback.current?.abort();
      const audio = context.current;
      context.current = null;
      if (audio) void audio.close().catch(() => {});
    };
  }, []);
  useLayoutEffect(() => {
    if (!active) stop();
  }, [active]);
  function enable() {
    if (!active || document.hidden) return;
    try {
      const audio = new AudioContext();
      context.current = audio;
      setSound(true);
      setFailed(false);
      void resumeAudio(audio).catch(() => {
        if (context.current === audio) {
          mute();
          setFailed(true);
        }
      });
    } catch {
      setFailed(true);
    }
  }
  async function speak(
    id: number,
    text: string,
    mood: Mood,
    count: number,
    cue = false,
  ) {
    stop();
    const audio = context.current;
    if (!active || !audio || document.hidden) return;
    const job = new AbortController();
    playback.current = job;
    const animate =
      !cue &&
      !reduced &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate) setPartial({ id, text: '' });
    try {
      const worker = new Worker(new URL('./voice.worker.ts', import.meta.url), {
        type: 'module',
      });
      const synthesis = new Promise<Playback>((resolve, reject) => {
        job.signal.onabort = () => {
          worker.terminate();
          reject();
        };
        worker.onerror = () => {
          worker.terminate();
          reject();
        };
        worker.onmessage = ({ data }: MessageEvent<Playback>) => {
          worker.terminate();
          resolve(data);
        };
        worker.postMessage([
          text,
          mood,
          count,
          take.current++,
          cooldown.current,
          cue,
        ]);
      });
      const [score] = await Promise.all([synthesis, resumeAudio(audio)]);
      if (job.signal.aborted) return;
      cooldown.current =
        score.delivery === 'clear' ? Math.max(0, cooldown.current - 1) : 2;
      const buffer = audio.createBuffer(1, score.pcm.length, score.rate);
      buffer.getChannelData(0).set(score.pcm);
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      gain.gain.value = 0.38;
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(audio.destination);
      let frame = 0;
      job.signal.onabort = () => {
        cancelAnimationFrame(frame);
        source.onended = null;
        gain.gain.linearRampToValueAtTime(0, audio.currentTime + 0.009);
        source.stop(audio.currentTime + 0.012);
      };
      source.onended = () => {
        if (playback.current === job) {
          playback.current = null;
          cancelAnimationFrame(frame);
          setPartial(null);
        }
      };
      const start = audio.currentTime;
      source.start(start);
      let index = 0,
        shown = '';
      function tick() {
        if (job.signal.aborted || !audio) return;
        const time = audio.currentTime - start;
        const prior = index;
        while (
          index < score.letters.length &&
          score.letters[index].when <= time
        )
          shown += score.letters[index++].g;
        if (index !== prior) setPartial({ id, text: shown });
        if (index < score.letters.length) frame = requestAnimationFrame(tick);
      }
      if (animate) tick();
    } catch {
      if (!job.signal.aborted) {
        mute();
        setFailed(true);
      }
    }
  }
  return {
    revision,
    sound,
    failed,
    partial,
    isPlaying: () => playback.current !== null,
    stop,
    mute,
    enable,
    speak,
  };
}

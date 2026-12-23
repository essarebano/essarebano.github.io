import { useLayoutEffect, useRef, useState } from 'react';
import { claimPlayback, resumeAudio } from '../resumeAudio';
import type { Playback } from './voice.worker';
import type { Mood } from './dialogue';
import { typing } from './typing';

// Each reply owns its animation and source. Retiring it also invalidates a
// pending module load or AudioContext.resume().
export function useSpeech(active: boolean, reduced: boolean) {
  const revision = useRef(0);
  const context = useRef<AudioContext | null>(null);
  const slept = useRef(false);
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
    claimPlayback('voice', false);
    setSound(false);
  }
  useLayoutEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      slept.current = true;
      stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      playback.current?.abort();
      const audio = context.current;
      context.current = null;
      if (audio) void audio.close().catch(() => {});
      claimPlayback('voice', false);
    };
  }, []);
  useLayoutEffect(() => {
    if (!active) stop();
  }, [active]);
  function enable() {
    if (!active || document.hidden || context.current) return;
    try {
      claimPlayback('voice', true);
      const audio = new AudioContext();
      context.current = audio;
      slept.current = false;
      setSound(true);
      setFailed(false);
      void resumeAudio(audio).catch(() => {
        if (context.current === audio) {
          mute();
          setFailed(true);
        }
      });
    } catch {
      claimPlayback('voice', false);
      setFailed(true);
    }
  }
  // Without sound, reveal the reply at a reading pace with the same controls.
  function type(id: number, text: string, mood: Mood) {
    const job = new AbortController();
    playback.current = job;
    const letters = typing(text, mood);
    const start = performance.now();
    let frame = 0,
      index = 0,
      shown = '';
    job.signal.onabort = () => cancelAnimationFrame(frame);
    setPartial({ id, text: '' });
    function tick() {
      const time = performance.now() - start;
      const prior = index;
      while (index < letters.length && letters[index].when <= time)
        shown += letters[index++].g;
      if (index === letters.length) {
        playback.current = null;
        setPartial(null);
        return;
      }
      if (index !== prior) setPartial({ id, text: shown });
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  async function speak(
    id: number,
    text: string,
    mood: Mood,
    count: number,
    cue = false,
  ) {
    stop();
    if (!active || document.hidden) return;
    // After an iPad sleeps, its old context may not resume, or say that it is
    // running and stay silent.
    if (
      context.current &&
      (slept.current || context.current.state === 'interrupted')
    ) {
      void context.current.close().catch(() => {});
      context.current = null;
      enable();
    }
    const audio = context.current;
    const animate = !cue && !reduced;
    if (!audio) {
      if (animate) type(id, text, mood);
      return;
    }
    const job = new AbortController();
    playback.current = job;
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

import { useLayoutEffect, useRef, useState } from 'react';
import {
  closeFriend,
  converse,
  greeting,
  isQuestion,
  lastHint,
  newProgress,
  normalize,
  remember,
  timeMood,
  type Mood,
  type Progress,
} from './dialogue';
import { savedMute, savedProgress } from './saved';
import { useSpeech } from './useSpeech';
import type { FileResult } from './files';

export function useCompanion(active: boolean, reduced: boolean) {
  const [progress, setProgress] = useState(savedProgress.read);
  const saved = useRef(progress);
  const [enabled, setEnabled] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const [mood, setMood] = useState<Mood>('grumpy');
  const speech = useSpeech(active, reduced);
  const questions = useRef(new Set<string>());
  const turn = useRef(0);
  const session = useRef(0);
  const lingering = useRef<{ mood: Mood; until: number } | null>(null);
  function update(p: Progress | null) {
    saved.current = p;
    setProgress(p);
    setTemporary(!savedProgress.write(p));
  }
  function leave() {
    session.current++;
    setEnabled(false);
    lingering.current = null;
    speech.mute();
  }
  useLayoutEffect(() => {
    function changed(event: StorageEvent) {
      if (event.key !== savedProgress.key && event.key !== null) return;
      const p = savedProgress.read();
      saved.current = p;
      setProgress(p);
      if (!p) {
        questions.current.clear();
        leave();
      }
    }
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);
  function forget() {
    if (
      !confirm(
        'Forget the companion, friendship and discoveries on this device? Your files will stay intact.',
      )
    )
      return false;
    leave();
    questions.current.clear();
    turn.current = 0;
    savedMute.write(false);
    update(null);
    return true;
  }
  function toggleSound(id: number) {
    if (speech.sound) {
      savedMute.write(true);
      speech.mute();
      return;
    }
    savedMute.write(false);
    speech.enable();
    // Answer the tap with a squeak so it is clear that sound works.
    void speech.speak(id, '', mood, saved.current?.count ?? 0, true);
  }
  function open(id: number) {
    if (!saved.current) return;
    session.current++;
    const now = new Date();
    const hello = greeting(saved.current, now);
    update({ ...saved.current, last: now.getTime() });
    setEnabled(true);
    setMood(hello.mood);
    // This runs inside the visitor's tap or key press, which unlocks audio.
    if (!savedMute.read()) speech.enable();
    void speech.speak(id, hello.text, hello.mood, saved.current.count);
    return hello;
  }
  // A read may complete after a reset in another tab or a switch to standard mode.
  // Keep its file output, but only apply discoveries to the originating session.
  function trackFile(id: number) {
    const startedIn = session.current;
    const soundToken = speech.revision.current;
    return (result: FileResult) => {
      if (startedIn !== session.current) return;
      discover(result, id, soundToken === speech.revision.current);
    };
  }
  function discover(result: FileResult, id: number, canSpeak: boolean) {
    const p = saved.current;
    if (!p) {
      if (result.discovery === 'postcard') update(newProgress());
      return;
    }
    if (result.discovery === 'reply') {
      update({ ...p, reply: true, hint: 0 });
      return;
    }
    if (!enabled || result.error) return;
    const next = {
      ...p,
      last: Date.now(),
      visited: remember(p.visited, result.discovery ? 'projects' : 'files'),
    };
    if (
      (result.discovery === 'projects' || result.discovery === 'listing') &&
      p.count === closeFriend &&
      !p.reply
    ) {
      next.hint =
        result.discovery === 'listing' ? lastHint : Math.max(1, p.hint);
      if (!p.hint && canSpeak)
        void speech.speak(id, 'Oh?', 'curious', closeFriend, true);
    }
    update(next);
  }
  function begin(text: string, command: boolean) {
    const p = saved.current;
    if (!enabled || !p) return;
    const q = normalize(text);
    const next = { ...p };
    if (
      next.count < closeFriend &&
      q &&
      isQuestion(text) &&
      !questions.current.has(q)
    ) {
      questions.current.add(q);
      next.count++;
    }
    if (command) next.pending = null;
    if (command && (next.count !== p.count || p.pending)) update(next);
    else saved.current = next;
  }
  function cancelOffer() {
    const p = saved.current;
    if (p?.pending && enabled) update({ ...p, pending: null });
  }
  function talk(text: string, id: number) {
    const p = saved.current;
    if (!enabled || !p) return;
    const count = p.count;
    const now = Date.now();
    const prior = lingering.current;
    const base =
      prior && prior.until > now
        ? prior.mood
        : timeMood(new Date(now).getHours());
    const result = converse(
      text,
      { ...p, count, last: now },
      base,
      turn.current++,
    );
    lingering.current =
      result.mood !== base ? { mood: result.mood, until: now + 120000 } : null;
    update(result.progress);
    setMood(result.mood);
    void speech.speak(id, result.text, result.mood, count);
    return result;
  }
  // Games answer outside the usual dialogue but keep the voice and mood.
  function say(text: string, feeling: Mood, id: number) {
    setMood(feeling);
    void speech.speak(id, text, feeling, saved.current?.count ?? 0);
  }
  /** Whether a line means something to the companion, without replying to it. */
  function knows(text: string) {
    const p = saved.current;
    return Boolean(enabled && p && converse(text, p, 'grumpy', 0).known);
  }
  return {
    progress,
    getFriendshipCount: () => saved.current?.count ?? null,
    temporary,
    enabled,
    mood,
    speech,
    toggleSound,
    leave,
    forget,
    open,
    trackFile,
    talk,
    say,
    knows,
    begin,
    cancelOffer,
  };
}

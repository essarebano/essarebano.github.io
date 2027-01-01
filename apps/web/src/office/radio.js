import {
  readOfficeMuted,
  readOfficeVolume,
  writeOfficeMuted,
  writeOfficeVolume,
} from '../desktop/storage';
import * as audio from './audio';
import { icon } from './icons';

/** The car radio and the sound switch. Both share their settings with the
 * office, where the same music plays on the headphones.
 * @param {(name: string) => any} find
 * @param {boolean} wanted whether music was playing in the office */
export function createRadio(find, wanted) {
  const radio = find('radio'),
    sound = find('sound'),
    silence = find('silence');
  let playing = false;
  let volume;
  /** Take over the sound and the volume, which the office can change. */
  function follow() {
    volume = readOfficeVolume();
    audio.mute(readOfficeMuted() !== false);
    audio.setMusicLevel(volume / 10);
    show();
  }
  function show() {
    const on = playing && !audio.muted;
    radio.setAttribute('aria-pressed', String(on));
    radio.title = on
      ? 'Pause After Hours'
      : 'Play After Hours and turn sound on';
    find('station').textContent = on ? 'After Hours' : 'Radio off';
    find('volume').textContent = 'Vol ' + volume;
    sound.innerHTML = icon(audio.muted ? 'mute' : 'speaker');
    silence.hidden = !audio.muted;
    sound.title = audio.muted ? 'Unmute sound' : 'Mute sound';
    sound.setAttribute('aria-label', sound.title);
  }
  function setMuted(muted) {
    audio.mute(muted);
    writeOfficeMuted(muted);
    show();
  }
  function setPlaying(value) {
    playing = value;
    show();
  }
  function fail() {
    setPlaying(false);
    find('station').textContent = 'No audio';
  }
  function tune(on) {
    wanted = false;
    if (audio.music(on, fail)) setPlaying(on);
    else fail();
  }
  radio.onclick = () => {
    // This tap already restarted the music, so it should not pause it again.
    if (audio.musicReturned()) return;
    // Asking for music also asks for sound, even after an earlier mute.
    const unmuting = audio.muted;
    const on = unmuting || !playing;
    if (unmuting) setMuted(false);
    tune(on);
  };
  sound.onclick = () => {
    setMuted(!audio.muted);
    audio.chirp();
  };
  function adjust(step) {
    volume = Math.max(1, Math.min(10, volume + step));
    audio.setMusicLevel(volume / 10);
    writeOfficeVolume(volume);
    show();
  }
  find('quieter').onclick = () => adjust(-1);
  find('louder').onclick = () => adjust(1);
  // Show music as paused while the device keeps it silent.
  audio.onMusicHeard((heard) => {
    if (playing !== heard) setPlaying(heard);
  });
  // The browser can keep this page and bring it back with Forward.
  window.addEventListener('pagehide', () => {
    audio.music(false);
    setPlaying(false);
  });
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) follow();
  });
  follow();
  return {
    /** Browsers allow sound only after a tap, so the music from the office
     * carries on when the visitor turns the key. */
    start() {
      if (wanted && !audio.muted) tune(true);
    },
  };
}

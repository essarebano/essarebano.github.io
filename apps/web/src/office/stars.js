import { $ } from './page';

/** The night sky behind the room. Its stars twinkle in a few groups, because
 * animating each one separately costs a layer apiece. */
export function drawStars() {
  const constellations = Array.from({ length: 6 }, (_, i) => {
    const group = document.createElement('div');
    group.style.animationDelay = -i * 0.9 + 's';
    $('#sky').append(group);
    return group;
  });
  for (let i = 0; i < Math.max(52, Math.min(190, innerWidth * 0.1)); i++) {
    const s = document.createElement('b');
    s.style.cssText =
      'left:' + Math.random() * 100 + '%;top:' + Math.random() * 100 + '%';
    constellations[i % constellations.length].append(s);
  }
}

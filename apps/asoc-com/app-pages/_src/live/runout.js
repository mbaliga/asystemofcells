// The Runout deck with its scrubber, in the board's frame.
import { createDeck, createScrub, sound } from '../deck.js';
const root = document.body, bar = document.querySelector('.bar'), msg = document.querySelector('.msg'), T = msg.firstChild; let asked = 0;
const deck = createDeck(root, { room: () => [14, 116], onState(p) { root.classList.toggle('live', p); window.tell({ playing: p }); } }), scrub = createScrub(bar, deck);
const ask = () => { asked = performance.now(); }; bar.querySelector('.go').addEventListener('click', () => { deck.toggle(); ask(); }); addEventListener('pointerdown', ask, true);
addEventListener('click', () => setTimeout(() => { if (sound.held) say('Your browser is holding the sound back. Tap once more.'); }, 1200)); let t0; const say = (m) => { T.textContent = m; msg.classList.add('on'); clearTimeout(t0); t0 = setTimeout(() => msg.classList.remove('on'), 5000); };
window.onset = (o) => { if (o.stop) deck.stop(); }; let last = performance.now(); setTimeout(() => deck.nudge(), 900);
(function f(t) { requestAnimationFrame(f); const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; deck.step(document.hidden ? 0 : dt, t); scrub(); })(last);

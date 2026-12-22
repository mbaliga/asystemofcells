// Made-up sample data in the shape Ping's own screenshot tests use (Fotoz, Notes, Inbox). Every message goes in through the app's real path: mail filter, report recogniser, clustering.
import { Store, sig, mailSignal, mailMatches, DAY } from './ping-core.js';
const MIN = 6e4, H = 36e5, PKG = { fotoz: 'com.example.fotoz', notes: 'com.example.notes' };
const crashText = (device, sdk, extra) => `=== Crash report — Fotoz ===
Error: OutOfMemoryError
Message: failed to allocate a 48 MB bitmap
Thread: decode-2
App: Fotoz 1.2.0 (31)
Package: com.example.fotoz
Device: ${device}, Android SDK ${sdk}

java.lang.OutOfMemoryError: failed to allocate a 48 MB bitmap
	at android.graphics.Bitmap.createBitmap(Bitmap.java:1113)
	at com.example.fotoz.ThumbCache.decode(ThumbCache.kt:88)
	at com.example.fotoz.Grid.bind(Grid.kt:41)${extra || ''}`;
/** Raw items as the three sources would hand them over. ago is minutes before now. */
const play = (p, id, ago, rating, author, body, device, v) => ({ via: 'play', p, id, ago, rating, author, body, device, v });
const gh = (n, ago, author, title, body) => ({ via: 'gh', p: 'fotoz', n, ago, author, title, body });
const mail = (id, ago, from, subject, body) => ({ via: 'mail', id, ago, from, subject, body });
const SEED = [
  gh(9, 5 * 1440, 'okonkwo-t', 'Export button does nothing', 'Tapping export does nothing on a large album.'),
  mail('ex1', 1440 + 90, 'Ines Duarte <ines@example.com>', '[Fotoz] Export does nothing', 'The export button does nothing when I tap it.'),
  play('fotoz', 'r4', 4 * 1440, 2, 'Mo', 'Export button still does nothing.', 'Pixel 8', '1.1.4'),
  play('fotoz', 'r3', 3 * 1440, 5, 'Hana', 'Love the new widgets on my home screen.', 'Pixel 9', '1.2.0'),
  play('notes', 'n1', 2 * 1440, 2, 'Petra', 'Dark mode text is unreadable at night.', 'Galaxy S24', '3.0.1'),
  mail('q1', 200, 'Leo Varga <leo@example.com>', 'Can I use it on two phones?', 'I have a work phone too. Does one sign in cover both?'),
];
export const BATCHES = [
  [gh(12, 52, 'sofia-lind', 'Crash on launch after 1.2 update', 'App crashes on launch since the 1.2 update.'),
    play('fotoz', 'r5', 41, 1, 'Ann Lee', 'Crashes on launch every time since the update.', 'Pixel 8a', '1.2.0'),
    mail('c1', 24, 'Tomas Reyes <tomas@example.com>', '[Fotoz] Closes on launch', 'Since the update it crashes on launch. Pixel 9.'),
    play('notes', 'n2', 15, 2, 'Bo', 'Text is unreadable in dark mode.', 'Pixel 7', '3.0.1'),
    play('fotoz', 'r6', 3, 2, 'Kwame', 'Still crashes on launch after update.', 'Galaxy A55', '1.2.0')],
  [mail('k1', 9, 'Mira Holt <mira@example.com>', '[Fotoz] it happened again', 'Scrolling an old album and it was gone.\n\n' + crashText('Pixel 9', 36)),
    play('fotoz', 'r7', 6, 4, 'Yusuf', 'New widgets are lovely on my home screen. A wide one too?', 'Pixel 9', '1.2.0'),
    mail('k2', 1, 'Jonas Weber <jonas@example.com>', '[Fotoz] Fwd: report', '> ' + crashText('Galaxy S24', 35).split('\n').join('\n> '))],
  [play('fotoz', 'r8', 4, 1, 'Dee', 'Export button does nothing on my album.', 'Moto G84', '1.2.0'),
    play('notes', 'n3', 1, 3, 'Aya', 'Please let me pin a note to the top.', 'Pixel 8', '3.0.1')],
];
export const PICKS = [['It closes every time I open it', 'Crashes on launch since the update.'], ['The export button is dead', 'Tapping it does nothing.'], ['Please add a wide widget', 'For my home screen, next to the new widgets.'], ['Lost my albums after a reset', 'Is there a way to get them back?']];

export function toSignal(st, r, now) {
  const at = now - r.ago * MIN;
  if (r.via === 'play') return sig({ sourceKey: `play:${PKG[r.p]}:${r.id}`, type: 'PLAY_REVIEW', title: `${r.rating}★ review`, body: r.body, authorName: r.author, rating: r.rating, createdAt: at, ingestedAt: now, projectId: r.p, metadataJson: JSON.stringify({ device: r.device, appVersionName: r.v, lang: 'en' }) });
  if (r.via === 'gh') return sig({ sourceKey: `github:me/fotoz#${r.n}`, type: 'GITHUB_ISSUE', title: r.title, body: r.body, authorName: r.author, createdAt: at, ingestedAt: now, projectId: r.p });
  const m = { messageId: r.id + '@example.com', from: r.from, to: ['support@example.com'], subject: r.subject, bodyText: r.body, dateMillis: at }, f = st.sources.find((s) => s.kind === 'MAILBOX_FILTER' && mailMatches(s.value, m));
  return mailSignal('m1', f ? f.projectId : 'inbox', m, now);
}
export function seed(clock) {
  const st = new Store(clock), now = clock();
  st.projects = [{ id: 'fotoz', name: 'Fotoz' }, { id: 'notes', name: 'Notes' }, { id: 'inbox', name: 'Inbox' }];
  st.sources = [['fotoz', 'GITHUB_REPO', 'me/fotoz'], ['fotoz', 'PLAY_PACKAGE', PKG.fotoz], ['fotoz', 'MAILBOX_FILTER', 'subject contains "[Fotoz]"'], ['notes', 'PLAY_PACKAGE', PKG.notes]].map(([projectId, kind, value]) => ({ projectId, kind, value }));
  st.health = ['github:me/fotoz', 'play:' + PKG.fotoz, 'play:' + PKG.notes, 'mail:m1'].map((sourceKey) => ({ sourceKey, lastSuccessAt: now - 30 * MIN, lastError: null }));
  SEED.forEach((r) => st.ingest(toSignal(st, r, now - 30 * MIN))); st.signals.forEach((s) => { s.ingestedAt = s.createdAt; });
  st.runClustering();
  const of = (k) => st.i(st.s(k).incidentId), up = (k, p) => { const m = st.members(of(k).id); Object.assign(of(k), { createdAt: m[0].createdAt, updatedAt: m[m.length - 1].createdAt }, p); };
  // as a person would have left them: titled and triaged
  up('github:me/fotoz#9', { summary: '' }); up(`play:${PKG.fotoz}:r3`, { title: 'Love the new widgets', summary: '', severity: 'LOW', status: 'ACKNOWLEDGED' }); up(`play:${PKG.notes}:n1`, { title: 'Dark mode text unreadable', summary: '' }); up('mail:m1:q1@example.com', { summary: '' });
  st.draft('mail:m1:ex1@example.com', 'Thanks Ines. We can reproduce this and are working on a fix for Fotoz.');
  const f = st.s(`play:${PKG.fotoz}:r4`); f.replyState = 'FAILED'; f.replyDraft = 'Thanks Mo. We are on it.'; st.addLog(f.sourceKey, f.replyDraft, 'FAILED', 403, null, now - DAY);
  const w = st.s(`play:${PKG.fotoz}:r3`); Object.assign(w, { replyState: 'SENT', sentReplyText: 'Thank you Hana!', repliedAt: now - 2 * DAY }); st.addLog(w.sourceKey, 'Thank you Hana!', 'SENT', 200, null, now - 2 * DAY);
  st.releases.fotoz = [{ version: '1.2.1', notes: 'it opens normally again and export works', at: now - 2 * H }];
  return st;
}

// ☎ 1-900-CYBER ☎  a late-night psychic hotline. madame byte (a cat) reads your cards.
// the whole thing is a state machine: ad → dialing → hold → room → reading. wrong numbers get their own little screens.
'use strict';

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduced ? Math.min(ms, 150) : ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('hotline:' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('hotline:' + k, JSON.stringify(v)); } catch {} } };

// ---------- sound: off until you turn it on. the hold music only plays if sound is on ----------
let AC = null, soundOn = store.get('sound', false);
const ac = () => (AC = AC || new AudioContext());
function tone(f, dur, when = 0, type = 'square', vol = .04) {
  if (!soundOn || !f) return; try { const a = ac(), t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02); } catch {}
}
const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], '*': [941, 1209], 0: [941, 1336], '#': [941, 1477] };
const beepKey = k => { const d = DTMF[k]; if (d) { tone(d[0], .12, 0, 'sine', .05); tone(d[1], .12, 0, 'sine', .05); } };
const ring = () => { for (let i = 0; i < 2; i++) { tone(440, .9, i * 1.6, 'sine', .03); tone(480, .9, i * 1.6, 'sine', .03); } };
let music = null;
function holdMusic(on) {
  clearInterval(music); music = null; if (!on || !soundOn) return;
  const tune = [523, 659, 784, 988, 880, 784, 659, 587, 523, 659, 784, 659, 587, 494, 523, 0]; let i = 0;
  music = setInterval(() => { const f = tune[i++ % tune.length]; tone(f, .22, 0, 'triangle', .035); if (i % 4 === 1) tone(f / 2, .4, 0, 'sine', .03); }, 240);
}
function paintSound() { $('soundBtn').textContent = soundOn ? '🔊 sound on' : '🔇 sound off'; $('soundBtn').setAttribute('aria-pressed', soundOn); }
$('soundBtn').onclick = () => { soundOn = !soundOn; store.set('sound', soundOn); paintSound(); if (S.mode === 'hold') holdMusic(true); if (!soundOn) holdMusic(false); tone(1320, .06); };

// ---------- madame byte: a pixel cat in a wizard hat, with a crystal ball ----------
const PAL = { K: '#0c0610', k: '#2a1830', p: '#9b30ff', l: '#c482ff', Y: '#ffd23f', G: '#c6ff3d', P: '#ff7ad9', w: '#fff3e8' };
const MADAME = [
  '..........KKK...........', '.........KpppK..........', '........KppYppK.........', '........KpppppK.........', '.......KpppppppK........',
  '.......KppYpppppK.......', '......KpppppppYpK.......', '......KppppppppppK......', '...KKKKKKKKKKKKKKKKKK...', '...KllllllllllllllllK...',
  '....KKKKKKKKKKKKKKKKK...', '....KkkkkkkkkkkkkkkK....', '...KkkkkkkkkkkkkkkkkK...', '...KkkGGGkkkkkkGGGkkK...', '...KkkGKGkkkkkkGKGkkK...',
  '...KkkkkkkkkkkkkkkkkK...', '...KkkkkkkkPPkkkkkkkK...', '..wKkkkkkkKkkKkkkkkkKw..', '...KkkkkkkkKKkkkkkkkK...', '....KkkkkkkkkkkkkkkK....', '.....KKKKKKKKKKKKKKK....',
];
function madame(glow = 0) {
  const c = document.createElement('canvas'); c.width = 24; c.height = 31; const g = c.getContext('2d');
  MADAME.forEach((row, y) => [...row.padEnd(24, '.')].slice(0, 24).forEach((ch, x) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  // the crystal ball
  const cx = 11.5, cy = 24.5, r = 5;
  for (let y = 19; y < 31; y++) for (let x = 5; x < 19; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d <= r + .5 && d > r - .6) { g.fillStyle = '#0c0610'; g.fillRect(x, y, 1, 1); }
    else if (d <= r - .6) { const t = (y - 19) / 10; g.fillStyle = (x + y + glow) % 5 === 0 ? '#ffffff' : t < .5 ? '#8fe4ff' : '#c482ff'; g.fillRect(x, y, 1, 1); }
  }
  g.fillStyle = '#fff'; g.fillRect(9, 22, 2, 1); g.fillRect(9, 23, 1, 1);
  g.fillStyle = '#0c0610'; g.fillRect(7, 29, 10, 2); g.fillStyle = '#ffd23f'; g.fillRect(8, 29, 8, 1);
  return c;
}

// ---------- the deck (all original cards) ----------
const DECK = [
  { e: '💄', n: 'The Lip Gloss', past: 'you kept it glossy through a messy season.', now: "you're one swipe away from your best mood.", next: 'a shiny little win is on its way.' },
  { e: '📱', n: 'The Flip Phone', past: 'someone left you on read and it built character.', now: "the text you're waiting on is closer than you think.", next: 'a very unexpected message pops up. answer it.' },
  { e: '🪩', n: 'The Disco Ball', past: 'you sparkled even when the room was dark.', now: 'people notice you way more than you realise.', next: 'one night out turns into a core memory.' },
  { e: '🐈‍⬛', n: 'The Cat', past: 'you learned to land on your feet.', now: "you need a nap, and honestly that's the prophecy.", next: 'independence looks really good on you.' },
  { e: '💔', n: 'The Ex', past: "you survived a plot twist that should've been cancelled.", now: "they're thinking about you. ignore that.", next: "closure arrives, and it's mostly you being hot." },
  { e: '👑', n: 'The Main Character', past: 'you finally stopped playing a side quest.', now: "it's your episode. act like it.", next: 'the spotlight finds you. wear something good.' },
  { e: '💬', n: 'The Group Chat', past: 'your friends had your back, even the dramatic ones.', now: 'the group chat knows something. ask.', next: 'a friend brings you a really good opportunity.' },
  { e: '🛍️', n: 'The Mall', past: 'you spent too much on something that was worth it.', now: 'treat yourself, but like, budget-ly.', next: 'money finds you through a weird little side door.' },
  { e: '✨', n: 'The Blinkie', past: 'you were extra before extra was cool.', now: 'your corner of the internet is glowing.', next: 'something you make goes a tiny bit viral.' },
  { e: '🌙', n: 'The 3AM Thought', past: 'you overthought it. it was fine.', now: 'your brain is loud tonight. drink some water.', next: 'a late-night idea turns out to be genius.' },
  { e: '🦋', n: 'The Glow Up', past: 'you shed a whole era, and that took guts.', now: "you're mid-transformation, so be patient.", next: 'the glow up lands. everyone asks what changed.' },
  { e: '🔮', n: 'The Crystal Ball', past: 'you saw this coming. you always do.', now: "trust the gut feeling. it's annoyingly right.", next: 'a hunch you have pays off big.' },
  { e: '🍒', n: 'The Cherry', past: 'you took a sweet risk.', now: 'flirty energy is very high right now.', next: 'a crush gets a little more real.' },
  { e: '⛓️', n: 'The Chain', past: 'something held you back, and you broke it.', now: "set one boundary today. it'll feel amazing.", next: 'you get free of something that was draining you.' },
  { e: '💿', n: 'The Burned CD', past: 'you got through it on your own playlist.', now: 'the right song is about to fix your whole mood.', next: 'a soundtrack moment is coming. romanticise it.' },
  { e: '🌧️', n: 'The Storm', past: 'it rained on you a lot. you got good at umbrellas.', now: 'a small mess is not a whole disaster.', next: 'the drama clears and the sky gets cute again.' },
  { e: '🎀', n: 'The Bow', past: 'you wrapped up a chapter nicely.', now: 'something is about to be gifted to you.', next: 'a new beginning shows up with a bow on it.' },
  { e: '🗝️', n: 'The Key', past: "you found the answer you'd been hunting for.", now: "the door you're staring at is unlocked.", next: 'access granted. a new room of your life opens.' },
];
const TOPICS = [
  { id: 'love', name: '💘 love', intro: 'your love life, babe. let me look.', close: ['kiss your mirror. that is an order.', "and no, don't text them first."] },
  { id: 'money', name: '💸 money', intro: "let's talk coins.", close: ['now close the shopping tab.', 'the bag is coming. hold it with both hands.'] },
  { id: 'glow', name: '🦋 glow up', intro: 'your glow up reading. sit up straight.', close: ['moisturise. the stars insist.', "you're already glowing, i'm just confirming."] },
  { id: 'enemies', name: '😈 enemies', intro: 'ooh. your enemies. my favourite topic.', close: ['let them watch. charge admission.', "they're not a threat, they're an audience."] },
  { id: 'work', name: '💼 work', intro: 'your work era. very professional of you.', close: ['ask for more. you deserve the raise.', 'answer that email. then log off.'] },
  { id: 'vibes', name: '🌀 vibes', intro: 'general vibes check, coming up.', close: ['the vibes are immaculate. carry on.', 'drink water. touch grass. come back gorgeous.'] },
];
const COLOURS = [['bubblegum', '#ff7ad9'], ['ultraviolet', '#9b30ff'], ['cyber lime', '#c6ff3d'], ['dial-up blue', '#22c8ff'], ['disco gold', '#ffd23f'], ['hot coral', '#ff6a2b'], ['milk', '#fff3e8'], ['midnight plum', '#5d1064']];

// seeded by the date + topic, so madame byte gives you the same reading all day (she's consistent like that)
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function rng(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); let s = h >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function reading(topicId) {
  const t = TOPICS.find(x => x.id === topicId), r = rng(today() + '|' + topicId + '|' + (store.get('salt', '') || ''));
  const deck = [...DECK]; for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const cards = deck.slice(0, 3), col = COLOURS[Math.floor(r() * COLOURS.length)], aura = [COLOURS[Math.floor(r() * COLOURS.length)], COLOURS[Math.floor(r() * COLOURS.length)]];
  const text = `${t.intro} in your past: ${cards[0].past} right now, ${cards[1].now} and next? ${cards[2].next} ${t.close[Math.floor(r() * 2)]}`;
  return { topic: t, cards, text, number: 1 + Math.floor(r() * 99), col, aura };
}

// ---------- the state machine ----------
const S = { mode: 'ad', num: '', timers: [] };
const scene = html => { $('scene').innerHTML = html; $('scene').className = 'scene m-' + S.mode; };
const later = (fn, ms) => S.timers.push(setTimeout(fn, ms));
function clearTimers() { S.timers.forEach(clearTimeout); S.timers = []; clearInterval(S.iv); holdMusic(false); }
function lcd(top, num) { $('lcdTop').textContent = top; $('lcdNum').innerHTML = num ? esc(num) : '&nbsp;'; }
function paintButtons() { $('callBtn').disabled = !(S.mode === 'ad' || S.mode === 'dial') || !S.num; $('hangBtn').disabled = S.mode === 'ad' && !S.num; }

function showAd() {
  clearTimers(); S.mode = 'ad'; S.num = '';
  scene(`<div class="sparkles"></div><span class="ball"></span><h1>MADAME BYTE</h1><div class="num">☎ 1-900-CYBER</div><p>psychic readings ✦ 24/7 ✦ operators are standing by</p><p>love · money · glow ups · enemies</p><span class="fine">*for entertainment only. madame byte is a cat. calls are free, the vibes are not. no real calls are made.</span>`);
  $('scene').querySelector('.ball').replaceWith(Object.assign(madame(), { role: 'img', ariaLabel: 'madame byte, a cat psychic in a wizard hat' }));
  lcd('1-900-CYBER', ''); paintButtons();
}
function press(k) {
  if (S.mode === 'room' || S.mode === 'reading' || S.mode === 'hold') return;
  if (S.mode !== 'dial') { clearTimers(); S.mode = 'dial'; S.num = ''; }
  if (S.num.length < 14) S.num += k; beepKey(k); lcd('dialing…', S.num); paintButtons();
}
function call() {
  if (!S.num) return; const n = S.num.replace(/\D/g, '');
  clearTimers(); lcd('calling…', S.num);
  if (/29237$/.test(n)) return hold();
  S.mode = 'wrong'; ring();
  const WRONG = {
    '2983': ['mrrp. meow. mrrrow.', "(translation: you've reached byte's private line. feed me and i'll tell your future. dial 2-9-2-3-7.)"],
    '0': ['operator here ☎', 'all of our psychics are cats right now. please dial 2-9-2-3-7 (C-Y-B-E-R).'],
    '911': ['this is a pretend psychic line', "if you have a real emergency, hang up and call your local emergency number. you're doing great."],
    '411': ['information, please', 'the number for madame byte is 2-9-2-3-7. it spells CYBER. it was always CYBER.'],
  };
  const jokes = [['the number you have dialed', 'is not psychic enough. please check the number and try again.'], ["you've reached your ex", 'please hang up. please. for both of us.'], ['this is the void', 'the void says hi. the void would like you to dial 2-9-2-3-7.'], ['☎ screeeeeeeee', "you've reached a fax machine from 1998. it does not know your future."], ['wrong number, babe', 'but i love the confidence. try C-Y-B-E-R.']];
  const [h, p] = WRONG[n] || jokes[n.split('').reduce((s, d) => s + +d, 0) % jokes.length];
  later(() => { scene(`<div class="static"></div><h2>${esc(h)}</h2><p>${esc(p)}</p><small>press hang up to try again</small>`); lcd('connected', S.num); }, reduced ? 100 : 1400);
  paintButtons();
}
function hold() {
  S.mode = 'hold'; ring(); let caller = 3 + Math.floor(Math.random() * 3); const start = caller;
  const MSGS = ['your call is very important to madame byte. she is finishing a nap.', 'please enjoy this hold music. it was composed by a cat.', 'did you know? madame byte has never been wrong. she has been rude, though.', "this call costs $0.00 a minute. we're not that kind of hotline.", 'the crystal ball is warming up. it runs on vibes and dial-up.'];
  let m = 0;
  const paint = () => {
    scene(`<h2>please hold…</h2><div class="caller">you are caller #${caller}</div><p class="msg">${esc(MSGS[m % MSGS.length])}</p><div class="meter" role="progressbar" aria-label="hold progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((start - caller) / start * 100)}"><i></i></div>
      <div class="eq" aria-hidden="true">${'<i></i>'.repeat(12)}</div><small>${soundOn ? '♪ hold music playing' : '♪ hold music is muted · turn sound on to hear it'}</small><button class="skip" id="skip">i'm impatient ⏭</button>`);
    $('scene').querySelector('.meter i').style.width = ((start - caller) / start * 100) + '%';
    $('skip').onclick = () => { $('scene').querySelector('.msg').textContent = "skipping the line costs $0.00. you're welcome."; clearTimers(); later(room, 700); };
  };
  paint(); lcd('on hold ♪', '1-900-CYBER'); later(() => holdMusic(true), reduced ? 0 : 1800);
  S.iv = setInterval(() => { document.querySelectorAll('.eq i').forEach(i => i.style.height = 4 + Math.random() * 22 + 'px'); }, 160);
  const step = () => { caller--; m++; if (caller <= 0) { clearTimers(); room(); return; } paint(); later(step, 2400); };
  later(step, 2400); paintButtons();
}
function room() {
  clearTimers(); S.mode = 'room'; tone(784, .1); tone(1175, .16, .1);
  scene(`<div class="who"><span class="me"></span><div><b>madame byte</b><span>mrrrow. i mean… welcome, darling. what shall the cards reveal?</span></div></div>
    <div class="topics">${TOPICS.map(t => `<button data-t="${t.id}">${t.name}</button>`).join('')}</div>`);
  $('scene').querySelector('.me').replaceWith(Object.assign(madame(1), { role: 'img', ariaLabel: 'madame byte' }));
  $('scene').querySelector('.topics').onclick = e => { const b = e.target.closest('[data-t]'); if (b) read(b.dataset.t); };
  $('scene').querySelector('.topics button').focus();
  lcd('connected ✦', 'madame byte'); paintButtons();
}
let lastReading = null;
async function read(topicId) {
  S.mode = 'reading'; const R = reading(topicId), seen = store.get('seen', {}), key = today() + topicId, again = seen[key];
  seen[key] = 1; store.set('seen', Object.fromEntries(Object.entries(seen).filter(([k]) => k.startsWith(today()))));
  lastReading = R;
  scene(`<div class="who"><span class="me"></span><div><b>${esc(R.topic.name)}</b><span>${again ? 'i already read this for you today, darling. same cards. the stars refresh at midnight.' : 'shuffling… the cards are being dramatic.'}</span></div></div>
    <div class="cards">${R.cards.map((c, i) => `<div class="tcard" id="t${i}"><div class="back"></div><div class="face"><i>${['past', 'present', 'future'][i]}</i><em>${c.e}</em><small>${esc(c.n)}</small></div></div>`).join('')}</div>
    <p class="reading" id="reading"></p>
    <div class="lucky" id="lucky" hidden><span>lucky number: ${R.number}</span><span>lucky colour: <i class="sw" id="sw"></i> ${esc(R.col[0])}</span><span>aura: ${esc(R.aura[0][0])} × ${esc(R.aura[1][0])}</span></div>
    <div class="acts" id="acts" hidden><button class="btn" id="saveBtn">💾 save my fortune</button><button class="btn ghost" id="anotherBtn">🔮 ask about something else</button></div>`);
  $('scene').querySelector('.me').replaceWith(Object.assign(madame(2), { role: 'img', ariaLabel: 'madame byte' }));
  $('sw').style.background = R.col[1];
  for (let i = 0; i < 3; i++) { await wait(again ? 250 : 700); if (S.mode !== 'reading') return; $('t' + i).classList.add('up'); tone(660 + i * 220, .12, 0, 'triangle'); }
  await wait(400); if (S.mode !== 'reading') return;
  const st = $('scene').querySelector('.who span'); if (st && !again) st.textContent = 'the cards have spoken. listen closely, darling.';
  await type($('reading'), R.text);
  if (S.mode !== 'reading') return;
  $('lucky').hidden = false; $('acts').hidden = false;
  $('saveBtn').onclick = saveFortune; $('anotherBtn').onclick = room;
}
async function type(el, text) {
  if (reduced) { el.textContent = text; return; }
  const words = text.split(' '); el.innerHTML = '<span></span><span class="cur">▌</span>'; const out = el.firstChild;
  for (let i = 0; i < words.length; i++) { if (S.mode !== 'reading') return; out.textContent += (i ? ' ' : '') + words[i]; if (i % 3 === 0) tone(1800 + Math.random() * 400, .02, 0, 'square', .015); await wait(55); }
  el.lastChild.remove();
}
function hangUp() { tone(480, .08); tone(320, .14, .08); showAd(); }

// ---------- save my fortune ----------
async function saveFortune() {
  const R = lastReading; if (!R) return;
  try { await Promise.all(['64px "Bagel Fat One"', '20px Silkscreen', '600 30px "Space Grotesk"'].map(f => document.fonts.load(f))); } catch {}
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, 380, 50, W / 2, 380, 900); bg.addColorStop(0, '#3a1660'); bg.addColorStop(1, '#0c0610'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff22'; for (let i = 0; i < 140; i++) { const x = (i * 197) % W, y = (i * 389) % H; g.fillRect(x, y, 3, 3); }
  g.textAlign = 'center'; g.font = '84px "Bagel Fat One"';
  [['#9b30ff', 8], ['#ff2bd6', 4], ['#ffd23f', 0]].forEach(([col, o]) => { g.fillStyle = col; g.fillText('☎ 1-900-CYBER', W / 2 + o, 120 + o); });
  g.font = '24px Silkscreen'; g.fillStyle = '#c482ff'; g.fillText(`madame byte reads: ${R.topic.name.replace(/^\S+\s/, '')}`, W / 2, 170);
  g.imageSmoothingEnabled = false; g.drawImage(madame(2), W / 2 - 96, 200, 192, 248);
  R.cards.forEach((cd, i) => {
    const x = 150 + i * 290, y = 480, w = 200, h = 290;
    g.fillStyle = '#ff2bd6'; g.fillRect(x + 10, y + 10, w, h); g.fillStyle = '#1a0d22'; g.fillRect(x, y, w, h); g.strokeStyle = '#fff3e8'; g.lineWidth = 6; g.strokeRect(x, y, w, h);
    g.fillStyle = '#c482ff'; g.font = '18px Silkscreen'; g.fillText(['past', 'present', 'future'][i], x + w / 2, y + 40);
    g.font = '96px serif'; g.fillText(cd.e, x + w / 2, y + 170); g.fillStyle = '#ffd23f'; g.font = '18px Silkscreen'; g.fillText(cd.n, x + w / 2, y + 255);
  });
  g.font = '600 30px "Space Grotesk"'; g.fillStyle = '#fff3e8'; let y = 860; const lines = []; let line = '';
  R.text.split(' ').forEach(wd => { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > 880) { lines.push(line); line = wd; } else line = t; }); lines.push(line);
  lines.slice(0, 8).forEach(l => { g.fillText(l, W / 2, y); y += 42; });
  y += 20; g.font = '22px Silkscreen'; g.fillStyle = '#c6ff3d'; y = Math.min(y, 1200); g.fillText(`lucky number ${R.number} · lucky colour ${R.col[0]}`, W / 2, y); g.fillStyle = '#ff7ad9'; g.fillText(`aura: ${R.aura[0][0]} × ${R.aura[1][0]}`, W / 2, y + 36);
  g.font = '20px Silkscreen'; g.fillStyle = '#fff3e8aa'; g.fillText('cyberthreed.github.io/cyber-hotline · for entertainment only', W / 2, 1310);
  const a = document.createElement('a'); a.download = 'my-madame-byte-fortune.png'; a.href = c.toDataURL('image/png'); a.click();
}

// ---------- the phone keypad ----------
const KEYS = [['1', ''], ['2', 'abc'], ['3', 'def'], ['4', 'ghi'], ['5', 'jkl'], ['6', 'mno'], ['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz'], ['*', ''], ['0', 'oper'], ['#', '']];
$('pad').innerHTML = KEYS.map(([k, s]) => `<button data-k="${k}" aria-label="${k}${s ? ' ' + s : ''}">${k}<small>${s || '&nbsp;'}</small></button>`).join('');
$('pad').onclick = e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); };
$('callBtn').onclick = call; $('hangBtn').onclick = hangUp;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[0-9*#]$/.test(e.key)) { press(e.key); const b = document.querySelector(`#pad [data-k="${CSS.escape(e.key)}"]`); if (b) { b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 110); } }
  else if (e.key === 'Backspace' && S.mode === 'dial') { S.num = S.num.slice(0, -1); lcd('dialing…', S.num); paintButtons(); }
  else if (e.key === 'Enter' && (S.mode === 'dial') && !e.target.closest('button')) call();
  else if (e.key === 'Escape') hangUp();
});

paintSound(); showAd();

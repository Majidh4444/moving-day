'use strict';
// The reward: evening falls, and the lights go on in the tidy house, room by room. And a picture of it to show around, without the name of any folder.
const night = el('div');
night.id = 'night';
$('#floors').after(night);
const stats = el('div');
stats.id = 'stats';
stage.append(stats);
night.innerHTML = `<i class="moon"></i><i class="glow"></i>` + Array.from({ length: 46 }, (_, i) => `<i class="star s${i}"></i>`).join('');
[...night.querySelectorAll('.star')].forEach((e, i) => {
  const q = seeded(i + 11);
  e.style.left = q() * 100 + '%';
  e.style.top = q() * 62 + '%';
  const w = 1.5 + q() * 2.2;
  e.style.width = e.style.height = w + 'px';
  e.style.animationDelay = q() * -5 + 's';
});
const cat = el('div');
cat.id = 'cat';
stage.append(cat);
cat.innerHTML = `<svg viewBox="0 0 90 62" aria-hidden="true"><path class="tail" d="M18 56 C-4 54 2 30 12 26" fill="none" stroke="#0b1230" stroke-width="7" stroke-linecap="round"/><path d="M14 60 C12 40 26 30 42 32 C46 30 48 26 48 20 L47 6 L56 13 H66 L75 6 L74 22 C74 32 68 38 64 40 L66 60 Z" fill="#0b1230"/><circle cx="56" cy="21" r="2" fill="#ffd97a"/><circle cx="67" cy="21" r="2" fill="#ffd97a"/></svg>`;
function facts() {
  const saw = SUM.before > SUM.now,
    l = [[SUM.moved || Object.keys(LIVE.moved).length, n => count(n), `folders, from ${many(SUM.from, 'place')} into one house`]];
  if (SUM.named) l.push([SUM.named, n => count(n), SUM.named === 1 ? 'folder with a clear name' : 'folders with a clear name']);
  if (SUM.freed > 2 ** 20) l.push([SUM.freed, n => size(n), 'of clutter gone']);
  if (saw) l.push([SUM.now, n => `${SUM.before} → ${n}`, `things in sight on drive ${yardOf()}`]);
  if (SUM.chats > 1) l.push([SUM.chats, n => count(n), 'AI chats still at hand']);
  return l;
}
SCENES.home = {
  async open() {
    const run1 = (this.run1 = {});
    stats.replaceChildren(el('h2', '', 'Welcome home'));
    const l = facts().map(([n, f, t]) => {
      const r = el('p'),
        b = el('b', '', f(0));
      r.append(b, el('span', '', t));
      stats.append(r);
      return [b, n, f, r];
    });
    words3(['The lights go on', 'Every folder is home.'], []);
    const lit = ROOMS.filter(r => r.boxes.length);
    await wait(1100);
    for (const [i, r] of lit.entries()) {
      if (S.scene !== 'home' || this.run1 !== run1) return;
      r.el.classList.add('on');
      for (const b of r.boxes) b.el.classList.add('on');
      if (l[i]) countUp(...l[i]);
      await wait(430);
    }
    for (const x of l.slice(lit.length)) countUp(...x);
    body.classList.add('awake');
    await wait(500);
    if (S.scene !== 'home' || this.run1 !== run1) return;
    if (!SUM.lit)
      try {
        SUM = await ask('lit');
        drawPath();
      } catch {}
    this.say();
  },
  leave() {
    this.run1 = null;
    body.classList.remove('awake');
    stats.replaceChildren();
    for (const e of document.querySelectorAll('.on')) e.classList.remove('on');
  },
  say() {
    if (!body.classList.contains('awake')) return;
    words3(
      [
        'Your folders are tidy',
        'The picture for your friends shows numbers and rooms, and no folder names. Loose files in Downloads and on the Desktop are still where you left them.',
      ],
      [
        ['Back to the day', leaveScene],
        ['Copy the picture', () => share('copy')],
        ['Save the picture', () => share('save')],
        ...(INFO.site ? [['Tell me how it went', () => ask('link', { to: 'feedback' })]] : []),
        INFO.get ? ['Get it for my PC', () => ask('get'), true] : ['Open my house', openHouse, true], // the website's demo has no house to open
      ],
    );
  },
};
function countUp(b, n, f, r) {
  r.classList.add('seen');
  if (still) {
    b.textContent = f(n);
    return;
  }
  const t = performance.now(),
    go = now => {
      const k = Math.min(1, (now - t) / 900);
      b.textContent = f(Math.round(n * (1 - (1 - k) ** 3)));
      if (k < 1 && b.isConnected) requestAnimationFrame(go);
    };
  requestAnimationFrame(go);
}

// ---- the picture ----
async function share(how) {
  const p = $('#say p');
  try {
    const data = picture().toDataURL('image/png');
    await ask('picture', { data, how });
    p.textContent = how === 'copy' ? 'Copied. Paste it wherever you like.' : 'Saved in your Pictures folder.';
  } catch (e) {
    p.textContent = dot(e.message);
  }
}
function picture() {
  const W = 1600,
    H = 900,
    c = el('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d'),
    q = seeded(5),
    ink = '#0b1230',
    sign = "Bahnschrift, 'DIN Alternate', 'Arial Narrow', sans-serif";
  const sky = x.createLinearGradient(0, 0, 0, H);
  for (const [k, v] of [
    [0, '#121a3e'],
    [0.55, '#3a3f7d'],
    [0.8, '#8a5f8f'],
    [0.88, '#c98a80'],
  ])
    sky.addColorStop(k, v);
  x.fillStyle = sky;
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff';
  for (let i = 0; i < 90; i++) {
    x.globalAlpha = 0.3 + q() * 0.6;
    x.beginPath();
    x.arc(q() * W, q() * H * 0.5, 0.8 + q() * 1.6, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  const moon = el('canvas'),
    mx = moon.getContext('2d');
  moon.width = moon.height = 90;
  mx.fillStyle = '#fff3c4';
  mx.arc(45, 45, 40, 0, 7);
  mx.fill();
  mx.globalCompositeOperation = 'destination-out';
  mx.beginPath();
  mx.arc(28, 34, 36, 0, 7);
  mx.fill();
  x.drawImage(moon, 1468, 44);
  const G1 = 760;
  x.fillStyle = '#0f1736';
  x.fillRect(0, G1, W, H - G1);
  // before: a pile of boxes, as many as there were
  const box = (px, py, w, r, c1) => {
    const h = w * 0.72;
    x.save();
    x.translate(px, py);
    x.rotate(r);
    x.fillStyle = '#b98a58';
    x.fillRect(-w / 2, -h / 2, w, h);
    x.fillStyle = '#d0a676';
    x.fillRect(-w / 2, -h / 2, w, h * 0.24);
    x.fillStyle = c1;
    x.fillRect(-w * 0.08, -h / 2, w * 0.16, h * 0.4);
    x.strokeStyle = ink;
    x.lineWidth = 2;
    x.strokeRect(-w / 2, -h / 2, w, h);
    x.restore();
  };
  const n = Math.min(150, Math.max(SUM.folders, 8)),
    base = Math.ceil((Math.sqrt(8 * n + 1) - 1) / 2),
    bw = Math.min(74, 520 / base);
  let i = 0;
  for (let row = 0, len = base; i < n; row++, len--)
    for (let k = 0; k < len && i < n; k++, i++)
      box(
        320 + (k - (len - 1) / 2) * bw * 1.02 + (q() - 0.5) * bw * 0.16,
        G1 - bw * 0.36 - row * bw * 0.66 + (q() - 0.5) * bw * 0.1,
        bw,
        (q() - 0.5) * 0.42,
        ['#f0dcbd', '#ffc933', '#5b9dff', '#ff8a5c', '#43c59a', '#ff8fb8'][(i * 7) % 6],
      );
  // now: the house with its lights on
  const hx = 660,
    hw = 860,
    top = 210,
    h = G1 - top,
    a = h * 0.27,
    m = h * 0.4,
    g = h - a - m,
    mid = top + a,
    low = mid + m,
    ins = hw * 0.085,
    R = {
      college: [hx, top, hw, a],
      photos: [hx, mid, hw * 0.37, m],
      projects: [hx + hw * 0.37, mid, hw * 0.63, m],
      learning: [hx, low, hw * 0.42, g],
      papers: [hx + hw * 0.42, low, hw * 0.37, g],
      work: [hx + hw * 0.79, low, hw * 0.21, g],
    };
  const glow = x.createRadialGradient(hx + hw / 2, mid + 120, 60, hx + hw / 2, mid + 120, 640);
  glow.addColorStop(0, 'rgb(255 214 130 / .55)');
  glow.addColorStop(1, 'rgb(255 214 130 / 0)');
  x.fillStyle = glow;
  x.fillRect(0, 0, W, G1);
  for (const r of ROOMS) {
    const [rx, ry, rw, rh] = R[r.id],
      attic = r.id === 'college';
    x.save();
    const o = new Path2D(
      attic ? `M${rx + ins} ${ry} H${rx + rw - ins} L${rx + rw} ${ry + rh} H${rx} Z` : `M${rx} ${ry} h${rw} v${rh} h${-rw} Z`,
    );
    x.fillStyle = r.boxes.length ? r.c : '#33406b';
    x.fill(o);
    x.save();
    x.clip(o);
    const l = x.createRadialGradient(rx + rw / 2, ry, 6, rx + rw / 2, ry, rw * 0.6);
    l.addColorStop(0, 'rgb(255 248 214 / .85)');
    l.addColorStop(1, 'rgb(255 248 214 / 0)');
    if (r.boxes.length) {
      x.fillStyle = l;
      x.fillRect(rx, ry, rw, rh);
    }
    const tall = r.id === 'learning' || r.id === 'papers',
      px = attic ? ins + 14 : 14,
      room1 = m => {
        const lane = (rh - 34) / m,
          iw = Math.min(tall ? lane * 0.56 : lane * 0.92, 96);
        return { lane, iw, fit: Math.floor((rw - px * 2 + 8) / (iw + 8)) };
      };
    let rows = 1;
    while (rows < (attic ? 1 : 3) && room1(rows).fit * rows < r.boxes.length) rows++;
    const { lane, iw, fit } = room1(rows),
      k = Math.min(fit * rows, r.boxes.length),
      used = Math.ceil(k / fit),
      dy = (rows - used) * lane;
    for (let i = 0; i < k; i++) {
      const row = Math.floor(i / fit),
        ix = rx + px + (i % fit) * (iw + 8),
        ih = tall ? iw * 1.24 : iw * 0.72,
        iy = ry + 30 + dy + lane * (row + 1) - 9 - ih;
      item(x, r.id, ix, iy, iw, ih, i, ink);
    }
    x.fillStyle = ink;
    for (let i = 0; i < (k ? used : 0); i++) x.fillRect(rx + px - 5, ry + 30 + dy + lane * (i + 1) - 9, rw - px * 2 + 10, 6);
    x.fillStyle = r.boxes.length ? ink : '#9aa6cc';
    x.font = `600 23px ${sign}`;
    x.fillText(r.sign.firstChild.textContent, rx + px - 2, ry + 27);
    x.restore();
    x.strokeStyle = ink;
    x.lineWidth = 5;
    x.lineJoin = 'round';
    x.stroke(o);
    x.restore();
  }
  x.strokeStyle = ink;
  x.lineWidth = 7;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(hx - 26, mid);
  x.lineTo(hx + hw + 26, mid);
  x.stroke();
  x.fillStyle = ink;
  x.fillRect(hx + hw * 0.72, top - 52, 44, 54);
  x.fillStyle = 'rgb(255 255 255 / .28)';
  for (const [dx, dy, r] of [
    [22, -74, 12],
    [34, -98, 16],
    [52, -128, 21],
  ]) {
    x.beginPath();
    x.arc(hx + hw * 0.72 + dx, top + dy, r, 0, 7);
    x.fill();
  }
  // words and numbers
  x.fillStyle = '#fff';
  x.font = `600 64px ${sign}`;
  x.fillText('My laptop, tidied', 62, 112);
  x.font = `400 27px ${sign}`;
  x.fillStyle = '#cdd6f5';
  x.fillText(`It was ${many(SUM.folders, 'folder')} in ${many(SUM.from, 'different place')}`, 62, 158);
  const l = facts()
      .slice(0, 4)
      .filter(f => f[0]),
    step = (W - 124) / 4;
  l.forEach(([v, f, t], i) => {
    const ax = 62 + i * step;
    x.fillStyle = '#ffd97a';
    x.font = `600 44px ${sign}`;
    x.fillText(f(v), ax, 826);
    x.fillStyle = '#cdd6f5';
    let s = 19;
    do x.font = `400 ${s--}px ${sign}`;
    while (x.measureText(t).width > step - 26 && s > 11);
    x.fillText(t, ax, 856);
  });
  x.textAlign = 'right';
  x.fillStyle = '#8f9bca';
  x.font = `600 20px ${sign}`;
  // Whoever sees the picture should be able to find the app.
  const web = (INFO.site || INFO.web || '').replace(/^https:\/\/|\/$/g, '');
  x.fillText('Moving Day' + (web ? ', free at ' + web : ''), W - 34, H - 16);
  return c;
}
function item(x, id, px, py, w, h, i, ink) {
  const f = (c, a, b, d, e) => {
      x.fillStyle = c;
      x.fillRect(px + a * w, py + b * h, d * w, e * h);
    },
    P = ['#8fd0ef', '#ffcf9a', '#cfe6f5', '#5d6fb3', '#ffd3c4', '#3b2f72'],
    B = ['#fff', '#ffd35c', '#ff9f7a', '#a9d4ff'];
  if (id === 'photos') {
    f('#fff', 0, 0, 1, 1);
    f(P[i % 6], 0.07, 0.1, 0.86, 0.66);
    x.fillStyle = ['#fff3c4', '#ffe08a', '#6f86a8', '#fff', '#b04a72', '#ffc933'][i % 6];
    x.beginPath();
    x.arc(px + w * (0.3 + (i % 3) * 0.2), py + h * 0.4, h * 0.14, 0, 7);
    x.fill();
    f(['#2f7d68', '#34537f', '#50658a', '#27365c', '#d98aa0', '#1f2a55'][i % 6], 0.07, 0.58, 0.86, 0.18);
  } else if (id === 'projects') {
    f('#fff', 0, 0, 1, 1);
    f(ink, 0, 0, 1, 0.22);
    f('#5b9dff', 0.09, 0.36, 0.36, 0.09);
    f('#ffb347', 0.55, 0.36, 0.28, 0.09);
    f('#43c59a', 0.16, 0.54, 0.5, 0.09);
    f('#c3ccdb', 0.16, 0.72, 0.34, 0.09);
  } else if (id === 'learning') {
    f(B[i % 4], 0, 0, 1, 1);
    f(ink, 0, 0, 0.15, 1);
    f('rgb(22 35 63 / .5)', 0.3, 0.22, 0.55, 0.05);
    f('rgb(22 35 63 / .5)', 0.3, 0.32, 0.4, 0.05);
  } else if (id === 'papers') {
    f('#fff', 0, 0, 1, 1);
    for (let k = 0; k < 5; k++) f('#c3ccdb', 0.15, 0.14 + k * 0.11, k === 4 ? 0.4 : 0.7, 0.035);
    x.fillStyle = '#ff8fb8';
    x.beginPath();
    x.arc(px + w * 0.76, py + h * 0.8, w * 0.12, 0, 7);
    x.fill();
  } else if (id === 'work') {
    f('#54469a', 0, 0.1, 1, 0.9);
    f('#2a2350', 0, 0.5, 1, 0.07);
    f(ink, 0.33, 0, 0.34, 0.1);
  } else {
    f('#cf9f68', 0, 0, 1, 1);
    f('#e0b985', 0, 0, 1, 0.24);
    f('#f0dcbd', 0.42, 0, 0.16, 0.4);
  }
  x.strokeStyle = ink;
  x.lineWidth = 2;
  x.strokeRect(px, py, w, h);
}

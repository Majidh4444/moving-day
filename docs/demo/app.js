'use strict';
let HOME = '',
  AI = null,
  INFO = {},
  boxes = [];
const ROOMS = [
  { id: 'photos', name: 'Photos', c: '#ffc933', then: 'One gallery: trips, events and everyday, side by side.' },
  { id: 'projects', name: 'Projects', c: '#5b9dff', then: 'Every project gets one spot. Older copies wait behind the newest.' },
  { id: 'college', name: 'College', c: '#ff8a5c', then: 'Up in the attic: all of it kept, none of it in your way.' },
  { id: 'learning', name: 'Learning', c: '#43c59a', then: 'Courses and books on one bookshelf, so you can pick up where you stopped.' },
  { id: 'papers', name: 'Papers', c: '#ff8fb8', then: 'One drawer to open when somebody asks for a document.' },
  { id: 'work', name: 'Work', c: '#b49bf0', then: 'Work gets its own room, apart from everything personal.' },
];
const askList = () => [
  ...(schooled() ? [['college', INFO.school ? `Is it for ${INFO.school}?` : 'Is it for school or college?']] : []),
  ['photos', 'Did I take it with a camera?'],
  ['projects', 'Am I building it myself?'],
  ['learning', 'Am I learning from it?'],
  ['papers', 'Does it prove who I am or what I did?'],
  ['work', INFO.work ? `Is it for ${INFO.work}?` : 'Is it for my job?'],
];
/// Not everybody goes to college. Without anything for it, this room is just the attic.
const schooled = () => !!INFO.school || room.college.boxes.length > 0;
const THINGS = [
  ['Holiday photo', 'photos', 'Trips'],
  ['App idea', 'projects', 'Web and apps'],
  ['Course video', 'learning', 'Courses'],
  ['Exam result', 'papers', 'Exams'],
  ['Work PDF', 'work', null],
  ['Old lab file', 'college', 'Labs'],
  ['Installer', null],
];
const $ = s => document.querySelector(s),
  room = Object.fromEntries(ROOMS.map(r => [r.id, r]));
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const svg = (tag, at) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in at) e.setAttribute(k, at[k]);
  return e;
};
const gb = mb => (mb >= 1024 ? (mb / 1024).toFixed(1) + ' GB' : mb >= 1 ? Math.round(mb) + ' MB' : 'under 1 MB');
const parent = p => p.slice(0, p.lastIndexOf('\\')).toLowerCase();
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));

// ---- what is where: a fresh look replaces all of it ----
const S = { mode: 'today', done: new Set(), next: 'photos', open: null, busy: false, compare: false, scene: null };
const stage = $('#stage'),
  body = document.body;
let floors = {},
  built = false;
const roof = [svg('path', { pathLength: 1 }), svg('path', { pathLength: 1 })];
$('#roof').append(...roof);
for (const r of ROOMS) {
  r.el = el('button', 'room');
  r.el.style.setProperty('--c', r.c);
  r.sign = el('span', 'sign', r.name);
  r.sub = el('small');
  r.sign.append(r.sub);
  r.el.append(r.sign);
  r.bare = el('span', 'bare', 'Nothing for this room yet');
  r.el.append(r.bare);
  r.el.onclick = () => {
    if (S.busy || S.open || !r.boxes.length) return;
    if (S.done.has(r.id)) enter(r.id);
    else {
      S.next = r.id;
      draw();
    }
  };
  r.el.setAttribute('aria-label', r.name);
  r.planks = [];
  r.boxes = [];
  r.shelves = [];
  $('#rooms').append(r.el);
  r.step = el('button');
  r.step.style.setProperty('--c', r.c);
  r.step.title = r.name;
  r.step.setAttribute('aria-label', r.name);
  r.step.onclick = () => {
    if (S.busy || S.mode === 'today' || !r.boxes.length) return;
    if (S.done.has(r.id)) enter(r.id);
    else {
      S.open = null;
      S.next = r.id;
      draw();
    }
  };
  $('#steps').append(r.step);
}
const goes = b => b.to,
  full = () => ROOMS.every(r => S.done.has(r.id) || !r.boxes.length),
  after = () => ROOMS.find(r => !S.done.has(r.id) && r.boxes.length);
const WHY = {
  use: 'You worked on this lately, so it stays where it is.',
  home: 'It is already where it belongs.',
  cloud: 'Your cloud drive looks after this folder. Moving it out would take it off your other devices, so it stays.',
  you: 'You chose to leave it here.',
};
function fill(d) {
  INFO = { ...INFO, ...d };
  HOME = d.home;
  AI = d.ai;
  boxes = d.boxes.map((b, i) => ({ ...b, i }));
  LIVE.moved = d.moved;
  LIVE.waiting = d.waiting;
  LIVE.places = d.places;
  $('#boxes').replaceChildren();
  built = false;
  $('#run').replaceChildren();
  for (const r of ROOMS) {
    r.boxes = boxes.filter(b => b.room === r.id);
    r.shelves = [];
    if (r.id === 'college') {
      r.sign.firstChild.textContent = r.step.title = schooled() ? r.name : 'Attic';
      r.bare.textContent = schooled() ? 'Nothing for this room yet' : 'Empty';
    }
    r.sub.textContent = schooled() || r.id !== 'college' ? HOME + '\\' + r.name : '';
    for (const b of r.boxes) {
      let s = r.shelves.find(s => s.name === b.shelf);
      if (!s) r.shelves.push((s = { name: b.shelf, piles: [] }));
      let p = b.family && s.piles.find(p => p[0].family === b.family);
      if (p) p.push(b);
      else s.piles.push([b]);
    }
    for (const s of r.shelves)
      for (const p of s.piles) {
        p.sort((a, b) => !!b.stay - !!a.stay || b.t - a.t);
        p.forEach((b, k) => {
          b.k = k;
          b.pile = p;
          b.shelfOf = s;
        });
      }
    r.shelves.sort((a, b) => b.piles.length - a.piles.length);
    r.tall = { learning: 1.24, papers: 1.24 }[r.id] ?? 0.72;
    r.places = new Set(r.boxes.filter(b => !b.stay).map(b => parent(b.path))).size;
    r.stay = r.boxes.filter(b => b.stay).length;
  }
  for (const b of boxes)
    if (!b.room) {
      b.k = 0;
      b.pile = [b];
    }
  const drives = [...new Set(boxes.map(b => b.path[0]))].sort();
  if (!drives.length) drives.push('C');
  $('#floors').replaceChildren();
  floors = {};
  for (const d of drives) {
    const f = (floors[d] = el('div', 'floor'));
    f.append(el('b', '', d + ':'), el('span', '', d === INFO.system ? 'Windows and apps stay here' : 'Apps and tools stay here'));
    $('#floors').append(f);
  }
  for (const b of boxes) {
    b.el = el('div', `box ${b.room ?? 'lost'} v${b.shelf === 'Events' ? 5 + (b.i % 3) : b.i % 5}`);
    b.el.style.setProperty('--c', b.room ? room[b.room].c : '#fff');
    b.el.append(el('span', 'lab', b.pile.length > 1 && !b.k ? b.family : b.label));
    b.el.tabIndex = 0;
    b.el.setAttribute('role', 'button');
    b.el.setAttribute('aria-label', `${b.label}, ${b.path}`);
    if (b.pile.length > 1 && !b.k) {
      b.el.classList.add('top');
      b.el.append(el('span', 'n', '×' + b.pile.length));
    } else if (b.stay && !b.k) {
      b.el.classList.add('top');
      b.el.append(el('span', 'n', 'stays'));
    } else if (!b.room) b.el.append(el('span', 'n', '?'));
    b.el.onpointerenter = b.el.onfocus = () => card(b);
    b.el.onpointerleave = b.el.onblur = () => {
      $('#card').hidden = true;
    };
    b.el.onclick = () => {
      if (S.busy) return;
      if (!S.open && isHome(b)) room[b.room].el.click();
      else if (!b.room && !b.stay) where(b);
      else go(b);
    };
    b.el.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        b.el.click();
      }
    };
    $('#boxes').append(b.el);
  }
  mark();
}
const isHome = b => !!b.room && !S.compare && S.done.has(b.room);

// ---- the mess: pushed apart just enough to see each box ----
const seeded = n => {
  let s = (n * 2654435761) >>> 0;
  return () => (s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 2 ** 32;
};
const hash = t => [...t].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
function label(b, w, hide) {
  const t = b.el.firstChild,
    long = Math.max(...t.textContent.split(/[ -]/).map(x => x.length)),
    one = b.room === 'photos' && isHome(b),
    size = Math.min(w > 110 ? 14 : 12.5, one ? (w * 0.94 - 6) / (t.textContent.length * 0.5) : (w * 0.86 - 9) / (long * 0.6));
  // A long word is broken rather than left out: a box without a name says nothing.
  const tight = size < 9.4;
  b.el.classList.toggle('s', hide || w < 34);
  b.el.classList.toggle('brk', tight);
  t.style.fontSize = (tight ? Math.max(8, Math.min(9.5, w * 0.15)) : size).toFixed(1) + 'px';
}
function heap(list, R, big) {
  const raw = b => 1 + Math.log10(1 + b.mb) * 0.17,
    sum = list.reduce((a, b) => a + raw(b) ** 2 * 0.72, 0);
  const u = Math.min(big ? 112 : 84, Math.sqrt((R.w * R.h * (big ? 0.98 : 1.1)) / sum));
  const o = list.map(b => {
    const g = seeded(hash(parent(b.path))),
      q = seeded(b.i + 7),
      w = u * raw(b),
      h = w * 0.72;
    q();
    return { b, w, h, r: (q() - 0.5) * 26, x: R.x + g() * R.w + (q() - 0.5) * R.w * 0.3, y: R.y + g() * R.h + (q() - 0.5) * R.h * 0.5 };
  });
  for (let n = 0; n < 260; n++) {
    for (let i = 0; i < o.length; i++)
      for (let j = i + 1; j < o.length; j++) {
        const a = o[i],
          c = o[j],
          dx = c.x - a.x,
          dy = c.y - a.y,
          px = ((a.w + c.w) / 2) * 0.98 - Math.abs(dx),
          py = ((a.h + c.h) / 2) * 1.02 - Math.abs(dy);
        if (px <= 0 || py <= 0) continue;
        if (px / R.w < (py / R.h) * 0.55) {
          const s = (px / 2) * 0.5 * (dx < 0 ? -1 : 1);
          a.x -= s;
          c.x += s;
        } else {
          const s = (py / 2) * 0.5 * (dy < 0 ? -1 : 1);
          a.y -= s;
          c.y += s;
        }
      }
    for (const a of o) {
      a.x = Math.max(R.x + a.w / 2, Math.min(R.x + R.w - a.w / 2, a.x));
      a.y = Math.max(R.y + a.h / 2, Math.min(R.y + R.h - a.h / 2, a.y));
    }
  }
  for (const a of o) a.b.mess = { x: a.x - a.w / 2, y: a.y - a.h / 2, w: a.w, h: a.h, r: a.r };
}

// ---- where everything sits for this window size ----
let G = {};
function measure() {
  const W = stage.clientWidth,
    H = stage.clientHeight,
    full = S.mode === 'today' || S.compare,
    fw = full ? W - 56 : W * 0.39 - 28,
    col = full ? 124 : 92;
  // A drive with more on it gets more floor.
  const names = Object.keys(floors),
    load = names.map(k => 14 + boxes.filter(b => b.path[0] === k).reduce((a, b) => a + (1 + Math.log10(1 + b.mb) * 0.17) ** 2, 0)),
    sum = load.reduce((a, b) => a + b, 0),
    free = H - 4 - 10 * (names.length - 1),
    least = Math.min(118, free / names.length),
    extra = free - least * names.length,
    F = {};
  let fy = 0;
  names.forEach((k, i) => {
    const h = Math.round(least + (extra * load[i]) / sum);
    F[k] = { x: 28, y: fy, w: fw, h };
    fy += h + 10;
  });
  for (const k in F) {
    const f = F[k];
    Object.assign(floors[k].style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: f.h + 'px' });
    heap(
      boxes.filter(b => b.path[0] === k),
      { x: f.x + col, y: f.y + 10, w: f.w - col - 12, h: f.h - 20 },
      full,
    );
  }
  // the house
  const x = W * 0.39 + 34,
    w = W - 40 - x,
    top = 16,
    bottom = H - 8,
    h = bottom - top,
    a = h * 0.27,
    m = h * 0.41,
    g = h - a - m,
    o = 1.5;
  const mid = top + a,
    low = mid + m,
    pw = w * 0.37,
    lw = w * 0.42,
    ppw = w * 0.37;
  const rect = {
    college: [x, top, w, a + o],
    photos: [x, mid - o, pw + o, m + o * 2],
    projects: [x + pw - o, mid - o, w - pw + o, m + o * 2],
    learning: [x, low - o, lw + o, g + o],
    papers: [x + lw - o, low - o, ppw + o * 2, g + o],
    work: [x + lw + ppw - o, low - o, w - lw - ppw + o, g + o],
  };
  const inset = w * 0.085;
  G = { x, mid, low, rect, inset };
  roof[0].setAttribute('d', `M${x - 22} ${mid} H${x + w + 22} M${x} ${mid} L${x + inset} ${top + 1} H${x + w - inset} L${x + w} ${mid}`);
  roof[1].setAttribute('d', `M${x - 26} ${bottom + 1} H${x + w + 26}`);
  for (const r of ROOMS) {
    const open = S.open === r.id,
      [rx, ry, rw, rh] = open ? [28, 0, W - 56, H - 6] : rect[r.id],
      attic = r.id === 'college';
    Object.assign(r.el.style, {
      left: rx + 'px',
      top: ry + 'px',
      width: rw + 'px',
      height: rh + 'px',
      clipPath: attic && !open ? `polygon(${inset}px 0, ${rw - inset}px 0, 100% 100%, 0 100%)` : 'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
    });
    const px = open ? 28 : attic ? inset + 12 : 12,
      planks = [];
    Object.assign(r.sign.style, { left: px + 'px', top: (open ? 20 : 9) + 'px' });
    const put = (p, bx, by, bw) => {
      const bh = bw * r.tall,
        lift = open ? 5 : 2;
      p.forEach((b, k) => {
        const n = Math.min(k, 4);
        b.home = { x: rx + bx + n * lift, y: ry + by - bh - n * lift, w: bw, h: bh, r: 0, k };
      });
    };
    const ph = open ? 24 : 17,
      b2 = 3;
    if (open) {
      // Short shelves share a row, and a shelf is only split when it cannot fit whole at a readable size.
      const aw = rw - px * 2 - 6;
      let bw, rows, best;
      for (bw = 146; bw > 60 && !(best && bw < 88); bw -= 2) {
        const per = Math.floor((aw + 4) / (bw + 14));
        rows = [];
        for (const s of r.shelves) {
          const spare = rows.find(w => w.used + 0.5 + s.piles.length <= per);
          if (spare) {
            spare.cells.push({ s, at: spare.used + 0.5, piles: s.piles });
            spare.used += 0.5 + s.piles.length;
          } else
            for (let i = 0; i < s.piles.length; i += per) {
              const piles = s.piles.slice(i, i + per);
              rows.push({ used: piles.length, cells: [{ s, at: 0, piles, more: i > 0 }] });
            }
        }
        const split = rows.filter(w => w.cells[0].more).length;
        if (rows.length * (bw * r.tall + ph + 32) <= rh - 74 && (!best || split < best.split)) best = { bw, rows, split };
      }
      if (best) ({ bw, rows } = best);
      const each = Math.min((rh - 74) / rows.length, bw * r.tall + ph + 60),
        step = bw + 14;
      let y = 66;
      for (const w of rows) {
        y += each;
        w.cells.forEach((c, i) => {
          const cx = px + c.at * step,
            last = i === w.cells.length - 1;
          planks.push([c.more ? c.s.name + ', continued' : c.s.name, cx, y - ph, last ? px + aw - cx : c.piles.length * step + 6]);
          c.piles.forEach((p, j) => put(p, cx + 10 + j * step, y - ph + b2, bw));
        });
      }
    } else if (attic) {
      const aw = rw - inset * 2 - 8,
        n = r.shelves.reduce((t, s) => t + s.piles.length, 0),
        gap = 14,
        unit = (aw - gap * (r.shelves.length - 1)) / n,
        bw = Math.min(unit - 5, (rh - 58) / r.tall);
      let sx = inset + 4;
      for (const s of r.shelves) {
        const sw = unit * s.piles.length;
        planks.push([s.name, sx, rh - ph - 9, sw, sw < s.name.length * 6.2 + 16]);
        s.piles.forEach((p, j) => put(p, sx + j * unit + 2, rh - ph - 9 + b2, bw));
        sx += sw + gap;
      }
    } else {
      // Many shelves in a low room: the planks get thin and lose their names, so that the things on them stay big enough to see.
      const aw = rw - 24 - 6,
        each = (rh - 34) / r.shelves.length,
        slim = each < 46,
        h = slim ? 5 : ph;
      r.shelves.forEach((s, i) => {
        const y = 30 + each * (i + 1),
          bw = Math.min((each - h - (slim ? 5 : 12)) / r.tall, aw / s.piles.length - 4);
        planks.push([s.name, px, y - h - 3, aw, slim]);
        s.piles.forEach((p, j) => put(p, px + 3 + j * (bw + 4), y - h - 3 + b2, bw));
      });
    }
    while (r.planks.length < planks.length) {
      const e = el('span', 'plank');
      r.planks.push(e);
      r.el.append(e);
    }
    r.planks.forEach((e, i) => {
      const p = planks[i];
      e.hidden = !p;
      if (!p) return;
      e.textContent = p[0];
      e.classList.toggle('slim', !!p[4]);
      Object.assign(e.style, { left: p[1] + 'px', top: p[2] + 'px', width: p[3] + 'px' });
    });
  }
}

function draw(delay) {
  body.className = [
    'live',
    S.mode !== 'today' && !S.compare ? 'house' : '',
    S.open ? 'in' : '',
    lived() ? 'lived' : '',
    S.scene ? 'scene at-' + S.scene : '',
    S.scene === 'home' && body.classList.contains('awake') ? 'awake' : '',
  ].join(' ');
  wall.hidden = !S.scene || S.scene === 'home';
  drawPath();
  measure();
  const all = full(),
    next = S.mode === 'plan' && !all && !S.open && !S.compare ? S.next : null;
  for (const r of ROOMS) {
    r.el.classList.toggle('empty', !r.boxes.length);
    r.el.classList.toggle('lit', S.done.has(r.id) && r.boxes.length > 0);
    r.el.classList.toggle('next', next === r.id);
    r.el.classList.toggle('open', S.open === r.id);
    r.el.tabIndex = S.mode === 'today' || S.compare || (S.open && S.open !== r.id) ? -1 : 0;
    r.step.classList.toggle('lit', S.done.has(r.id) && r.boxes.length > 0);
    r.step.disabled = !r.boxes.length;
    if ((S.open || next) === r.id) r.step.setAttribute('aria-current', 'step');
    else r.step.removeAttribute('aria-current');
  }
  for (const b of boxes) {
    const home = isHome(b),
      p = home ? b.home : b.mess,
      st = b.el.style;
    st.setProperty('--d', (delay?.get(b) ?? 0) + 'ms');
    st.setProperty('--x', p.x);
    st.setProperty('--y', p.y);
    st.setProperty('--r', p.r + 'deg');
    st.width = p.w + 'px';
    st.height = p.h + 'px';
    st.zIndex = home ? 500 - b.k : 10 + b.i + (b.room || b.stay ? 0 : 150) + (next && next === b.room ? 200 : 0);
    const c = b.el.classList;
    label(b, p.w, home && (!S.open || b.k > 0));
    c.toggle('out', home);
    c.toggle('taped', home || (!!next && next === b.room));
    c.toggle('dim', !!next && !home && next !== b.room);
    const off = S.open ? S.open !== b.room || b.k > 4 : home ? b.k > 4 : all && !S.compare;
    c.toggle('gone', off);
    b.el.tabIndex = off || (home && !S.open) ? -1 : 0;
  }
  $('#floors').style.opacity = S.open || (all && !S.compare) ? 0 : 1;
  $('#run').hidden = !(all && !S.compare && !S.open && !S.scene);
  if (!$('#run').hidden) run();
  $('#compare').hidden = !all || !!S.open || !!S.scene;
  for (const e of $('#compare').children)
    ((e.textContent = e.dataset.v === 'today' ? (lived() ? 'Before' : 'Today') : lived() ? 'Now' : 'Plan'),
      e.setAttribute('aria-pressed', (e.dataset.v === 'today') === S.compare));
  $('#steps').hidden = S.mode === 'today' || !!S.scene;
  flow(next);
  if (!S.scene) say(next, all);
  else if (!WORK.busy) SCENES[S.scene].say();
  $('#card').hidden = true;
}

// ---- the arrows: from every place, into one room ----
function flow(id) {
  const f = $('#flow');
  f.replaceChildren();
  if (!id) return;
  const r = room[id],
    [rx, ry, rw, rh] = G.rect[id],
    { x, mid, low, inset } = G,
    tops = [],
    thin = [],
    ink = '#16233f';
  // Rooms on the left are entered through the wall; the others along the floor above them.
  const wall = rx < x + 5,
    y = wall ? ry + rh * 0.5 : (ry > mid + 5 ? low : mid) + 2,
    jx = x - 30,
    end = id === 'college' ? x + inset * 0.5 + 26 : wall ? x + 24 : rx + 120,
    d = wall ? `M${jx} ${y} H${end - 13}` : `M${jx} ${y} H${end - 14} Q${end} ${y} ${end} ${y + 12}`;
  const tip = wall
    ? `${end},${y} ${end - 15},${y - 12} ${end - 15},${y + 12}`
    : `${end},${y + 25} ${end - 12},${y + 10} ${end + 12},${y + 10}`;
  for (const b of r.boxes) {
    const a = b.mess,
      z = b.home,
      x1 = a.x + a.w / 2,
      y1 = a.y + a.h / 2,
      m = Math.max(40, (jx - x1) * 0.55),
      width = 1.6 + Math.log10(1 + b.mb) * 0.9;
    if (!b.k) tops.push((b.ghost = svg('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 2 })));
    b.lines = [
      [ink, width + 2],
      [r.c, width],
    ].map(([stroke, w]) => {
      const p = svg('path', {
        d: `M${x1} ${y1} C${x1 + m} ${y1} ${jx - m * 0.6} ${y} ${jx} ${y}`,
        pathLength: 1,
        stroke,
        'stroke-width': w.toFixed(1),
      });
      p.style.animationDelay = (b.i % 9) * 45 + 'ms';
      return p;
    });
    thin.push(b.lines);
  }
  const trunk = [
    [ink, 11],
    [r.c, 7],
  ].map(([stroke, w]) => {
    const p = svg('path', { d, pathLength: 1, stroke, 'stroke-width': w, class: 'trunk' });
    return p;
  });
  f.append(
    ...tops,
    ...thin.map(l => l[0]),
    ...thin.map(l => l[1]),
    trunk[0],
    svg('polygon', { points: tip, fill: r.c, stroke: ink, 'stroke-width': 2, 'stroke-linejoin': 'round', class: 'trunk' }),
    trunk[1],
  );
}

async function moveIn(id) {
  if (S.busy) return;
  S.busy = true;
  const r = room[id],
    delay = new Map(),
    gap = Math.min(90, 1500 / r.boxes.length),
    order = [...r.boxes].sort((a, b) => b.k - a.k || a.shelfOf.name.localeCompare(b.shelfOf.name) || a.i - b.i);
  // Each line goes out as its box leaves.
  const keep = [...$('#flow').childNodes];
  order.forEach((b, i) => delay.set(b, i * gap));
  S.done.add(id);
  r.el.classList.remove('lit');
  const left = after();
  measure();
  for (const b of order) {
    const p = b.home,
      st = b.el.style;
    st.setProperty('--d', delay.get(b) + 'ms');
    st.setProperty('--x', p.x);
    st.setProperty('--y', p.y);
    st.setProperty('--r', '0deg');
    st.width = p.w + 'px';
    st.height = p.h + 'px';
    st.zIndex = 500 - b.k;
    label(b, p.w, true);
    setTimeout(
      () => {
        for (const e of [...b.lines, b.ghost]) e?.classList.add('off');
      },
      still ? 0 : delay.get(b) + 500,
    );
  }
  $('#acts').replaceChildren();
  r.step.classList.add('lit');
  await wait(order.length * gap + 880);
  keep.forEach(e => e.remove());
  if (left) S.next = left.id;
  S.busy = false;
  S.last = id;
  r.el.classList.add('lit', 'pulse');
  setTimeout(() => r.el.classList.remove('pulse'), 700);
  draw();
}
function enter(id) {
  S.open = id;
  draw();
}
function leave() {
  const id = S.open;
  S.open = null;
  draw();
  room[id]?.el.focus({ preventScroll: true });
}

// ---- the narrator ----
function say(next, all) {
  const acts = $('#acts'),
    h = $('#say h2'),
    p = $('#say p');
  acts.replaceChildren();
  const btn = (t, f, main) => {
    const b = el('button', main === true ? 'main' : main || '', t);
    b.onclick = f;
    acts.append(b);
    return b;
  };
  const text = (a, b) => {
    h.textContent = a;
    p.textContent = b;
  };
  if (S.open) {
    const r = room[S.open],
      spare = r.boxes.filter(b => b.k).length,
      home = r.boxes.filter(b => b.stay === 'home' && b.shelf === 'AI').length;
    text(
      `Inside ${r.name}`,
      (r.shelves.length > 1
        ? `Each shelf is a folder: ${r.shelves.map(s => s.name).join(', ')}.`
        : `The shelf is one folder: ${r.shelves[0].name}.`) +
        (AI && home
          ? ` The AI shelf is your ${AI.split('\\').pop()} folder, so ${many(home, 'project')} ${home === 1 ? 'is' : 'are'} already home.`
          : '') +
        (spare ? ` ${many(spare, 'older copy', 'older copies')} ${spare === 1 ? 'waits' : 'wait'} behind the newest.` : ''),
    );
    const i = ROOMS.indexOf(r),
      others = ROOMS.filter(x => S.done.has(x.id) && x !== r && x.boxes.length),
      then = others.find(x => ROOMS.indexOf(x) > i) ?? others[0];
    if (waiting(r).length) btn(`Move ${r.name} for real`, () => goRoom(r));
    if (then) btn(`Go to ${then.name}`, () => enter(then.id));
    btn('Back to the house', leave, true);
    return;
  }
  const lost = boxes.filter(b => !b.room && !b.stay).length;
  if (S.mode === 'today' || S.compare) {
    const places = new Set(boxes.map(b => parent(b.path))).size,
      most = Math.max(0, ...boxes.map(b => b.pile.length));
    if (!boxes.length) {
      text('No folders to sort', 'I found no folders of yours that need a room. I can still look for what nobody needs.');
      btn('Look again', () => arrive());
      btn('Clean out', () => scene('clean'), true);
      return;
    }
    if (!lived() && !boxes.some(b => movable(b) || (!b.room && !b.stay))) {
      const c = boxes.filter(b => b.stay === 'cloud').length;
      text(
        c === boxes.length ? 'Your folders live in a cloud drive' : 'Nothing here has to move',
        (c
          ? `${INFO.cloud ?? 'Your cloud drive'} looks after ${c === 1 ? 'this folder' : `these ${c} folders`} and copies every change to your other devices, so I leave ${c === 1 ? 'it' : 'them'} alone. `
          : 'Every folder is where it belongs, or you are working on it. ') +
          'I can still look for what nobody needs, outside of the cloud.',
      );
      if (after()) btn('Show me the house', start);
      btn('Clean out', () => scene('clean'), true);
      return;
    }
    text(
      lived() ? 'This is how it was' : 'This is your PC today',
      `${many(boxes.length, 'folder')} of yours, kept in ${many(places, 'different place')}.` +
        (most > 2 ? ` One project exists ${most} times.` : '') +
        (lost && !S.compare
          ? ` I am not sure about ${lost === 1 ? 'the one' : `the ${lost}`} marked with a question mark: click ${lost === 1 ? 'it' : 'them'} to choose a room.`
          : ''),
    );
    if (S.compare || Object.keys(LIVE.moved).length) offer(btn);
    else if (projects1().length) btn('Move just one project', pickOne);
    if (S.compare)
      btn(
        lived() ? 'Back to now' : 'Back to the plan',
        () => {
          S.compare = false;
          draw();
        },
        true,
      );
    else if (after() || all) btn('Show me the tidy version', start, true);
    return;
  }
  if (all && lived()) return onward(text, btn);
  if (all) {
    const n = boxes.filter(b => movable(b) && LIVE.moved[b.path]).length,
      all1 = boxes.filter(movable).length;
    text(
      n ? `${n} of ${many(all1, 'folder')} ${n === 1 ? 'has' : 'have'} moved` : 'This is the plan. Nothing has moved yet',
      `${n ? 'The house shows how it will look at the end' : `One house in ${HOME}, a room for each kind of thing`}. Click a room to see what goes into it, and a box to choose another room.` +
        (lost
          ? ` ${many(lost, 'folder')} I was not sure about ${lost === 1 ? 'stays' : 'stay'} where ${lost === 1 ? 'it is' : 'they are'}.`
          : ''),
    );
    btn(
      'Start over',
      () => {
        S.done.clear();
        S.mode = 'today';
        S.next = after()?.id;
        S.last = null;
        draw();
      },
      'quiet',
    );
    offer(btn, true);
    return;
  }
  const r = room[next],
    most = Math.max(...r.boxes.map(b => b.pile.length)),
    n = r.places,
    home = r.boxes.filter(b => b.stay === 'home').length,
    use = r.boxes.filter(b => b.stay === 'use').length;
  text(
    `${r.name}: ${n > 1 ? `${words[n] ?? n} places become one` : 'one tidy room'}`,
    `${many(r.boxes.length, 'folder')}, ${gb(r.boxes.reduce((a, b) => a + b.mb, 0))}${most > 2 ? `, one of them ${most} times over` : ''}. ${use ? `${use === 1 ? 'One stays where it is, because you are' : `${use} stay where they are, because you are`} working on ${use === 1 ? 'it' : 'them'}. ` : home ? `${home === 1 ? 'One is' : `${home} are`} already in the right place. ` : ''}${use || home ? '' : r.then}`,
  );
  if (S.last) btn(`Step inside ${room[S.last].name}`, () => enter(S.last));
  btn('Show them moving in', () => moveIn(next), true);
}
function start() {
  S.mode = 'plan';
  if (!room[S.next]?.boxes.length || S.done.has(S.next)) S.next = after()?.id;
  draw();
}

function card(b) {
  if (S.busy) return;
  const n = b.chats ? Object.values(b.chats).reduce((a, n) => a + n) : 0,
    chat = n
      ? `It has ${Object.entries(b.chats)
          .map(([k, n]) => `${n} ${k}`)
          .join(', ')} chat${n > 1 ? 's' : ''}.`
      : '',
    c = $('#card'),
    r = room[b.room],
    p = b.el.getBoundingClientRect();
  c.style.setProperty('--c', r?.c ?? '#c2d3e0');
  c.replaceChildren(el('h3', '', b.label), el('p', 'meta', gb(b.mb) + (b.last ? `, last changed ${b.last}` : '')));
  const real = LIVE.moved[b.path],
    still = b.to === b.path;
  const way = el('div', 'way');
  if (still) way.append(el('i', 'to'), el('code', '', b.path));
  else way.append(el('i'), el('code', '', b.path), el('i', 'to'), el('code', '', goes(b)));
  c.append(way);
  if (b.pile.length > 1)
    c.append(
      el(
        'p',
        'meta',
        b.k
          ? `Older copy ${b.k} of ${b.pile.length - 1}. It is kept, behind the newest.`
          : `The one to keep in front, of ${b.pile.length} copies.`,
      ),
    );
  const tell = [
    b.stay ? WHY[b.stay] : !b.room ? 'I am not sure what this is. Click it to choose a room, or leave it.' : '',
    chat,
    real
      ? 'Moved for real. Click to see it or put it back.'
      : b.room && !b.stay && !(isHome(b) && !S.open)
        ? 'Click to move it for real.'
        : '',
  ]
    .filter(Boolean)
    .join(' ');
  if (tell) c.append(el('p', 'meta', tell));
  c.hidden = false;
  const w = c.offsetWidth,
    h = c.offsetHeight;
  c.style.left = Math.max(10, Math.min(innerWidth - w - 10, p.left + p.width / 2 - w / 2)) + 'px';
  c.style.top = (p.top - h - 14 > 6 ? p.top - h - 14 : Math.min(innerHeight - h - 6, p.bottom + 14)) + 'px';
}

// ---- from now on: a new thing falls past the questions until one says yes ----
let falling = false;
const ICON = {
  room: '<path d="M4 25 V13 L16 4 L28 13 V25 Z" fill="#ffc933"/><path d="M13 25 V17 h6 V25" fill="#fff"/>',
  link: '<path d="M3 16 h18" stroke-dasharray="4 4"/><path d="M19 9 L28 16 L19 23 Z" fill="#43c59a"/>',
  chat: '<path d="M4 5 H28 V20 H15 L8 27 V20 H4 Z" fill="#5b9dff"/><path d="M9 10.5 h14 M9 15 h9" stroke="#fff"/>',
  back: '<path d="M27 25 V15 a6 6 0 0 0 -6 -6 H9" fill="none"/><path d="M12 2 L3 9 L12 16 Z" fill="#ff8a5c"/>',
};
/// Before the first move the left side says what the button will do. The questions for new things come when the house is real.
function run() {
  const e = $('#run'),
    kind = lived() ? 'ask' : 'plan';
  e.style.width = stage.clientWidth * 0.39 - 34 + 'px';
  if (built === kind) return;
  built = kind;
  e.className = kind;
  e.replaceChildren(el('h3', '', kind === 'plan' ? 'When you press the button' : 'Where do I save something new?'));
  if (kind === 'plan') {
    const l = el('div', 'will');
    for (const [i, t, w] of [
      ['room', 'One room moves at a time', 'You start each one, and you can stop after any folder.'],
      ['link', 'Old addresses keep working', 'A hidden link leads from the old place to the new one.'],
      ...(boxes.some(b => b.chats) ? [['chat', 'AI chats come along', 'Claude, Codex and Copilot chats open at the new address.']] : []),
      ['back', 'You can put it all back', 'Every folder goes back to where it was, with one click.'],
    ]) {
      const p = el('div', 'step1'),
        x = el('div'),
        pic = svg('svg', { viewBox: '0 0 32 30', 'aria-hidden': 'true' });
      pic.innerHTML = ICON[i];
      x.append(el('b', '', t), el('span', '', w));
      p.append(pic, x);
      l.append(p);
    }
    e.append(l);
    return;
  }
  const tray = el('div', 'tray'),
    ol = el('ol');
  for (const t of THINGS.filter(t => t[1] !== 'college' || schooled())) {
    const b = el('button', 'thing', t[0]);
    b.onclick = () => drop(t, b);
    tray.append(b);
  }
  for (const [id, q] of askList()) {
    const li = el('li');
    li.dataset.id = id;
    li.style.setProperty('--c', room[id].c);
    li.append(el('span', 'q', q), el('span', 'wire'), el('span', 'door', room[id].name));
    ol.append(li);
  }
  const li = el('li');
  li.dataset.id = 'none';
  li.style.setProperty('--c', '#fff');
  li.append(el('span', 'q', 'None of these?'), el('span', 'wire'), el('span', 'door', 'Leave it'));
  ol.append(li);
  e.append(tray, ol);
}
async function drop([name, id, shelf], from) {
  if (falling || S.busy) return;
  falling = true;
  const o = stage.getBoundingClientRect(),
    at = e => {
      const r = e.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };
  const t = el('span', 'token', name);
  stage.append(t);
  let p = at(from);
  const tw = p.w;
  const go = async (x, y, ms, extra) => {
    const a = t.animate([{ translate: `${p.x}px ${p.y}px` }, { translate: `${x}px ${y}px`, ...extra }], {
      duration: still ? 1 : ms,
      easing: 'cubic-bezier(.5, 0, .2, 1)',
      fill: 'forwards',
    });
    p = { x, y };
    await a.finished.catch(() => {});
  };
  t.style.translate = `${p.x}px ${p.y}px`;
  for (const li of document.querySelectorAll('#run li')) {
    const q = at(li.firstChild),
      hit = li.dataset.id === (id ?? 'none');
    li.classList.add('at');
    await go(q.x + q.w - tw * 0.5, q.y + 3, 330);
    await wait(hit ? 350 : 190);
    li.classList.remove('at');
    if (!hit) continue;
    li.classList.add('yes');
    const d = at(li.lastChild);
    await go(d.x + d.w - tw * 0.6, d.y, 420);
    if (id) {
      const r = room[id],
        b = at(r.el);
      await go(b.x + b.w / 2 - tw / 2, b.y + b.h / 2, 620, { scale: 0.7 });
      r.el.classList.add('pulse');
      setTimeout(() => r.el.classList.remove('pulse'), 700);
    }
    setTimeout(() => li.classList.remove('yes'), 700);
    break;
  }
  await wait(200);
  t.remove();
  falling = false;
  if (!full() || S.open || S.compare || S.scene) return;
  $('#say h2').textContent = id ? `${name}: ${room[id].name}` : `${name}: leave it in Downloads`;
  $('#say p').textContent = id
    ? `Save it in ${[HOME, room[id].name, shelf ?? INFO.workShelf].join('\\')}`
    : 'You need it once. The clean-out finds old ones, and you decide what goes.';
}

for (const e of $('#compare').children)
  e.onclick = () => {
    S.compare = e.dataset.v === 'today';
    draw();
  };
addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.open && !document.querySelector('dialog[open]')) leave();
});
let timer;
addEventListener('resize', () => {
  clearTimeout(timer);
  timer = setTimeout(() => S.busy || draw(), 120);
});

'use strict';
// The clean-out: a pile for each kind of thing that nobody needs, one block for so many MB. What is ticked flies into the bin, and only emptying the bin deletes.
const C = { items: [], state: '', clear: false, unit: 2 ** 30 };
const KINDS = [
  ['parts', 'Project libraries', 'npm or pip brings them back', '#5b9dff'],
  ['temp', 'Temporary files', 'Programs left them behind', '#b49bf0'],
  ['copies', 'Duplicate files', 'The other copy stays', '#ffc933'],
  ['unpacked', 'ZIPs, unpacked', 'What was in them stays', '#ff8a5c'],
  ['setups', 'Setup files', 'You can download them again', '#43c59a'],
  ['left', 'Empty folders', 'And dead shortcuts', '#ff8fb8'],
].map(([id, name, why, c]) => ({ id, name, why, c }));
const sum = l => l.reduce((n, j) => n + j.bytes, 0),
  of = k => C.items.filter(j => j.kind === k.id),
  ticked = () => C.items.filter(j => j.tick),
  UNITS = [50, 100, 200, 500, 1024, 2048, 5120, 10240].map(m => m * 2 ** 20);
SCENES.clean = {
  async open() {
    stand();
    if (SUM.skip.n) {
      C.state = 'full';
      C.items = [];
      C.unit = UNITS.find(u => SUM.skip.bytes / u <= 40) ?? UNITS.at(-1);
      heapUp(SUM.skip.bytes, SUM.skip.n);
      this.say();
    } else await sniff();
  },
  leave() {
    if (C.state === 'looking') ask('stop').catch(() => {});
    C.state = '';
  },
  say() {
    if (C.state === 'choose') {
      const l = ticked(),
        all = C.items.length,
        small = l.length && sum(l) < 2 ** 20;
      if (!all)
        return words3(
          ['Nothing to throw out', 'I found no libraries of old projects, no duplicates and no leftovers.' + kept1()],
          [goOn()],
        );
      words3(
        [
          l.length ? `Throw out ${small ? 'the leftovers' : size(sum(l))}?` : 'What can go?',
          'Click a pile to look through it. It all goes into the bin of Moving Day first, and you can take it back out until you empty the bin.',
        ],
        [
          ['Not now', leaveScene],
          ...(l.length
            ? [['Throw it in the bin', toss, true]]
            : [
                [
                  'I need all of this',
                  () => {
                    C.clear = true;
                    leaveScene();
                  },
                  true,
                ],
              ]),
        ],
      );
    }
    if (C.state === 'full')
      words3(
        [
          `${size(SUM.skip.bytes)} in the bin`,
          'Nothing is deleted yet. Open a few projects and photos first: the bin waits, even if you close Moving Day.' +
            (SUM.skip.away ? ` Drive ${SUM.skip.away}: is not connected, so its things wait for it.` : ''),
        ],
        [
          ['Take it all back out', () => unToss()],
          ['See what is in it', inside1],
          ['Look for more', () => sniff()],
          ['Empty the bin', sure, true],
        ],
      );
  },
};
const svgSkip = `<svg viewBox="0 0 340 130" aria-hidden="true"><path d="M6 8 H334 L300 118 H40 Z" fill="#ffc933" stroke="#16233f" stroke-width="5" stroke-linejoin="round"/><path d="M2 8 H338" stroke="#16233f" stroke-width="9" stroke-linecap="round"/><path d="M88 14 L104 114 M170 14 V114 M252 14 L236 114" stroke="#16233f" stroke-width="4" opacity=".5"/><path d="M64 118 v9 M276 118 v9" stroke="#16233f" stroke-width="8" stroke-linecap="round"/></svg>`;
const svgCab = `<svg viewBox="0 0 150 130" aria-hidden="true"><path d="M8 112 V62 L34 24 H92 V112 Z" fill="#ff8a5c" stroke="#16233f" stroke-width="5" stroke-linejoin="round"/><path d="M22 62 L40 36 H64 V62 Z" fill="#d9e9f4" stroke="#16233f" stroke-width="4" stroke-linejoin="round"/><path d="M92 100 H150" stroke="#16233f" stroke-width="12"/><path d="M8 84 h12" stroke="#ffd97a" stroke-width="8"/><circle cx="42" cy="112" r="15" fill="#16233f"/><circle cx="42" cy="112" r="5" fill="#c2d3e0"/><circle cx="118" cy="112" r="15" fill="#16233f"/><circle cx="118" cy="112" r="5" fill="#c2d3e0"/></svg>`;
function stand() {
  wall.replaceChildren();
  C.piles = el('div', 'piles');
  C.box = el('div', 'skip');
  C.sum = el('p', 'big');
  C.in = el('div', 'heap');
  const front = el('div', 'front');
  front.innerHTML = svgSkip;
  C.tub = el('div', 'tub');
  const cab = el('div', 'cab');
  cab.innerHTML = svgCab;
  C.tub.append(C.in, front, cab);
  C.disks = el('div', 'disks');
  C.box.append(C.sum, C.tub, C.disks);
  wall.append(C.piles, C.box);
  C.fill = 0;
  gauge();
  level(0);
}
const level = bytes => {
  C.sum.replaceChildren(el('b', '', size(bytes) === 'under 1 MB' && !bytes ? '0 GB' : size(bytes)), ' in the bin');
};
/// How full each drive is. After the bin is emptied, the free part grows.
function gauge(was) {
  C.disks.replaceChildren(
    ...SUM.drives.map(d => {
      const e = el('div', 'disk'),
        bar = el('div', 'fill'),
        i = el('i'),
        old = was?.find(x => x.name === d.name);
      bar.append(i);
      e.append(el('b', '', d.name + ':'), bar, el('span', '', `${size(d.free)} free`));
      const used = x => (1 - x.free / x.all) * 100 + '%';
      i.style.width = used(old ?? d);
      if (old && d.free - old.free > 2 ** 26) {
        e.classList.add('more');
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            i.style.width = used(d);
          }),
        );
      }
      return e;
    }),
  );
}
async function sniff() {
  C.state = 'looking';
  C.piles.replaceChildren();
  C.piles.className = 'piles sniffing';
  const n = el('b', '', '0'),
    at = el('code');
  C.sniff = [n, at];
  C.piles.append(n, el('span', '', 'folders looked at'), at);
  words3(
    ['Looking for what nobody needs', 'Nothing changes. Projects you used in the last two weeks are left alone.'],
    [['Stop', leaveScene]],
  );
  WORK.busy = false;
  try {
    const d = await ask('junk');
    if (S.scene !== 'clean' || C.state !== 'looking') return;
    C.items = d.items;
    C.noList = d.noList;
    C.inUse = d.busy;
    C.yours = d.yours;
    if (!C.items.length && !SUM.skip.n) C.clear = true;
    C.state = 'choose';
    piles();
    SCENES.clean.say();
  } catch (e) {
    if (S.scene === 'clean')
      words3(
        ['I could not look through everything', dot(e.message)],
        [
          ['Back to the house', leaveScene],
          ['Try again', sniff, true],
        ],
      );
  }
}
Host.on('sniffing', p => {
  if (C.state !== 'looking') return;
  C.sniff[0].textContent = count(p.folders);
  C.sniff[1].textContent = p.now;
});
function piles() {
  C.piles.className = 'piles';
  C.piles.replaceChildren();
  C.unit = UNITS.find(u => sum(C.items) / u <= 58 && Math.max(...KINDS.map(k => sum(of(k)))) / u <= 26) ?? UNITS.at(-1);
  const tall = Math.max(1, ...KINDS.map(k => Math.ceil(Math.round(sum(of(k)) / C.unit) / 2)));
  const bh = Math.max(13, Math.min(42, Math.floor((wall.clientHeight - 215) / tall) - 3)),
    bw = Math.min((C.piles.clientWidth - 60) / 12 - 8, bh * 1.9);
  wall.style.setProperty('--bh', bh + 'px');
  wall.style.setProperty('--bw', Math.floor(bw) + 'px');
  const line = el('div', 'line');
  C.piles.append(line);
  let d = 0;
  for (const k of KINDS) {
    const l = of(k),
      e = (k.el = el('div', 'pile'));
    e.style.setProperty('--c', k.c);
    k.stack = el('div', 'stack');
    const b = button(['', () => through(k)]);
    b.className = 'open1';
    b.setAttribute('aria-label', `Look through: ${k.name}`);
    b.disabled = !l.length;
    b.append(k.stack);
    k.num = el('b');
    k.tick = el('button', 'goes');
    k.tick.hidden = !l.length;
    k.tick.setAttribute('aria-label', `Throw out: ${k.name}`);
    k.tick.onclick = () => {
      const on = !l.some(j => j.tick);
      for (const j of l) j.tick = on;
      bricks(k);
      SCENES.clean.say();
    };
    const foot = el('div', 'foot');
    foot.append(k.num, k.tick, el('h3', '', k.name), el('small', '', l.length ? k.why : 'Nothing found'));
    e.append(b, foot);
    C.piles.append(e);
    bricks(k);
    for (const x of k.stack.children) x.style.animationDelay = (d += 16) + 'ms';
  }
  C.piles.append(el('p', 'unit', `One block is ${size(C.unit)}.${kept1()}`));
}
/// What the clean-out leaves alone, and why.
const kept1 = () => {
  const n = (C.noList || 0) + (C.yours || 0); // nothing says how to get them back, or files of the user's own are in them
  return (
    (C.inUse ? ` ${many(C.inUse, 'project')} in use ${C.inUse === 1 ? 'keeps' : 'keep'} everything.` : '') +
    (n
      ? ` ${n}${C.inUse ? ' more' : n === 1 ? ' project' : ' projects'} ${n === 1 ? 'keeps its' : 'keep their'} libraries, to be safe.`
      : '')
  );
};
/// Ticked blocks are solid, the others only an outline.
function bricks(k) {
  const l = of(k),
    on = sum(l.filter(j => j.tick)),
    all = sum(l),
    n = l.length ? Math.max(1, Math.round(all / C.unit)) : 0,
    solid = l.some(j => j.tick) ? Math.max(1, Math.min(n, Math.round(on / C.unit))) : 0;
  k.stack.replaceChildren(...Array.from({ length: n }, (_, i) => el('i', i < solid ? 'brick' : 'brick not')));
  k.num.textContent = !l.length ? '–' : k.id === 'left' && all < 2 ** 20 ? count(l.reduce((s, j) => s + j.n, 0)) : size(on || all);
  if (on && on < all) k.num.append(el('em', '', `of ${size(all)}`));
  k.tick.setAttribute('aria-pressed', l.length > 0 && l.every(j => j.tick) ? 'true' : l.some(j => j.tick) ? 'mixed' : 'false');
  k.tick.textContent = !l.some(j => j.tick) ? 'Keep' : l.every(j => j.tick) ? 'To the bin' : 'Some go';
}
// ---- looking through one pile ----
const sheet1 = dialog('through', 'through-title');
function through(k) {
  if (C.state !== 'choose') return;
  const l = of(k),
    h = el('h2', '', k.name),
    said = el(
      'p',
      'said',
      {
        parts:
          'Libraries and build files, such as node_modules and venv, of projects you have not used for two weeks. Your own code stays, and each line says how to get them back.',
        temp: 'Files that programs keep to work faster, or forgot to delete.',
        copies:
          'Files that exist twice. Every byte is compared before one of them goes, and once more before the bin is emptied. The other one stays.',
        unpacked:
          'ZIP files whose whole content also lies next to them, unpacked. Every byte is compared, and once more before the bin is emptied.',
        setups: 'Programs do not need these after they are installed. Keep the ones you could not download again.',
        left: 'Empty folders, files that Office forgot, and shortcuts that lead nowhere.',
      }[k.id],
    ),
    rows = el('div', 'rows'),
    acts = el('div', 'acts');
  h.id = 'through-title';
  const set = [];
  const total = () => {
    h.textContent = `${k.name}: ${sizeOf(sum(l.filter(j => j.tick)))} of ${size(sum(l))}`;
  };
  for (const j of l) {
    const r = el('label', 'one'),
      i = el('input'),
      t = el('span', 'txt');
    i.type = 'checkbox';
    i.checked = j.tick;
    i.onchange = () => {
      j.tick = i.checked;
      total();
    };
    set.push([i, j]);
    t.append(el('b', '', j.label), el('small', '', [j.why, j.again].filter(Boolean).join('. ')));
    if (j.where) t.append(el('code', '', j.where));
    r.title = j.some.join('\n') + (j.n > j.some.length ? `\nand ${count(j.n - j.some.length)} more` : '');
    r.append(i, t, el('em', '', j.bytes ? size(j.bytes) : ''));
    rows.append(r);
  }
  const all = v => () => {
    for (const [i, j] of set) i.checked = j.tick = v;
    total();
  };
  acts.append(button(['Untick all', all(false)]), button(['Tick all', all(true)]), button(['Done', () => sheet1.close(), true]));
  total();
  sheet1.style.setProperty('--c', k.c);
  sheet1.replaceChildren(h, said, rows, acts);
  sheet1.onclose = () => {
    bricks(k);
    SCENES.clean.say();
  };
  sheet1.showModal();
  rows.scrollTop = 0;
}
// ---- into the bin ----
function drop1(k, from) {
  const b = el('i', 'brick');
  b.style.setProperty('--c', k.c);
  b.style.setProperty('--r', ((C.in.children.length * 37) % 13) - 6 + 'deg');
  const a = from.getBoundingClientRect();
  from.classList.add('went');
  C.in.append(b);
  const z = b.getBoundingClientRect(),
    x = a.left - z.left,
    y = a.top - z.top;
  return b
    .animate(
      [
        { translate: `${x}px ${y}px` },
        { translate: `${x * 0.45}px ${Math.min(y, 0) - 150}px`, offset: 0.55, rotate: '-140deg' },
        { translate: '0 0' },
      ],
      { duration: still ? 1 : 760, easing: 'cubic-bezier(.4, 0, .5, 1)' },
    )
    .finished.catch(() => {});
}
async function toss() {
  C.state = 'throwing';
  const base = SUM.skip.bytes;
  let got = 0;
  const flying = [];
  for (const k of KINDS) k.tick.disabled = true;
  const list = KINDS.flatMap(k =>
      of(k)
        .filter(j => j.tick)
        .sort((a, b) => b.bytes - a.bytes),
    ),
    done = new Map();
  const no = await each(
    list,
    async j => {
      const k = KINDS.find(k => k.id === j.kind),
        r = await ask('throw', { id: j.id });
      SUM.skip = r.skip;
      got += r.bytes;
      level(base + got);
      const d = (done.get(k) ?? 0) + j.bytes;
      done.set(k, d);
      j.gone = true;
      const solid = [...k.stack.querySelectorAll('.brick:not(.not)')],
        part = sum(of(k).filter(j => j.tick)),
        upto = of(k).some(j => j.tick && !j.gone) ? Math.floor((d / Math.max(1, part)) * solid.length) : solid.length;
      for (const b of solid.slice(0, upto))
        if (!b.classList.contains('went')) {
          flying.push(drop1(k, b));
          await wait(55);
        }
    },
    (j, n, all) => `${j.label}: ${n} of ${all}`,
  );
  await Promise.all(flying);
  C.items = [];
  C.no = no;
  await catchUp();
  if (S.scene !== 'clean') return;
  C.state = 'full';
  if (!SUM.skip.n) {
    await sniff();
    return;
  }
  level(SUM.skip.bytes);
  C.piles.classList.add('spent');
  SCENES.clean.say();
  if (no.length)
    $('#say p').textContent =
      tell(no.map(([j, w]) => [{ label: j.label }, w])) + 'Everything else is in the bin, and nothing is deleted yet.';
}
function heapUp(bytes, n) {
  C.in.replaceChildren(
    ...Array.from({ length: Math.max(1, Math.min(46, Math.round(bytes / C.unit))) }, (_, i) => {
      const b = el('i', 'brick');
      b.style.setProperty('--c', KINDS[(i * 5) % 6].c);
      b.style.setProperty('--r', ((i * 37) % 13) - 6 + 'deg');
      return b;
    }),
  );
  level(bytes);
  C.piles.className = 'piles waiting1';
  C.piles.replaceChildren(el('b', '', count(n)), el('span', '', n === 1 ? 'thing waits in the bin' : 'things wait in the bin'));
}
/// The bin from inside: one thing can come back out alone, and a thing on a drive that no longer exists can be forgotten.
async function inside1() {
  const h = el('h2', '', 'In the bin'),
    said = el('p', 'said', 'Take out what you still need. The rest waits here.'),
    rows = el('div', 'rows'),
    acts = el('div', 'acts');
  h.id = 'through-title';
  let changed = false;
  const show = d => {
    SUM.skip = d.skip;
    h.textContent = d.items.length ? `In the bin: ${size(d.skip.bytes)}` : 'The bin is empty';
    rows.replaceChildren(
      ...d.items.map(j => {
        const r = el('div', 'one own1'),
          t = el('span', 'txt'),
          k = KINDS.find(k => k.id === j.kind);
        r.style.setProperty('--c', k?.c ?? '#fff');
        t.append(el('b', '', j.label), el('small', '', j.away ? `Drive ${j.away}: is not connected` : (k?.name ?? '')));
        if (j.where) t.append(el('code', '', j.where));
        r.title = (j.some ?? []).join('\n') + (j.n > (j.some?.length ?? 0) ? `\nand ${count(j.n - j.some.length)} more` : '');
        const act1 = (text, what, warn) =>
          button([
            text,
            async e => {
              if (warn && !e.target.dataset.sure) {
                e.target.dataset.sure = 1;
                e.target.textContent = 'Sure?';
                said.textContent = warn;
                return;
              }
              for (const b of rows.querySelectorAll('button')) b.disabled = true;
              try {
                show(await ask(what, { id: j.id }));
                changed = true;
                said.textContent = what === 'forget' ? `${j.label} is off the list.` : `${j.label} is back in its place.`;
              } catch (x) {
                said.textContent = dot(x.message);
                for (const b of rows.querySelectorAll('button')) b.disabled = false;
              }
            },
          ]);
        r.append(
          t,
          el('em', '', j.bytes ? size(j.bytes) : ''),
          j.away
            ? act1(
                'Forget it',
                'forget',
                `Only do this if drive ${j.away}: is gone for good. Moving Day can not put ${j.label} back after that.`,
              )
            : act1('Take it out', 'unthrow'),
        );
        return r;
      }),
    );
  };
  try {
    show(await ask('bin'));
  } catch (e) {
    said.textContent = dot(e.message);
  }
  acts.append(button(['Close', () => sheet1.close(), true]));
  sheet1.replaceChildren(h, said, rows, acts);
  sheet1.onclose = async () => {
    sheet1.onclose = null;
    if (!changed || S.scene !== 'clean') return;
    await catchUp();
    SCENES.clean.open();
  };
  sheet1.showModal();
  rows.scrollTop = 0;
}
async function unToss() {
  words3(['Taking it all back out', 'Every thing goes back to its place.'], []);
  WORK.busy = true;
  let bad;
  try {
    SUM.skip = (await ask('unthrow')).skip;
  } catch (e) {
    bad = e.message;
  }
  WORK.busy = false;
  await catchUp();
  if (bad)
    return words3(
      ['Not everything is back', dot(bad)],
      [
        ['Close', leaveScene],
        ['See what is in it', inside1, true],
      ],
    );
  stand();
  await sniff();
}
function sure() {
  const d = $('#small') ?? dialog('small', 'small-title'),
    h = el('h2', '', `Delete ${size(SUM.skip.bytes)} for good?`),
    acts = el('div', 'acts');
  h.id = 'small-title';
  acts.append(
    button(['Keep the bin', () => d.close(), true]),
    button([
      'Empty it',
      () => {
        d.close();
        haulAway();
      },
    ]),
  );
  d.replaceChildren(
    h,
    el(
      'p',
      'said',
      `${many(SUM.skip.n, 'thing')} with ${many(SUM.skip.files, 'file')}. This cannot be undone, and it does not go through the Recycle Bin of Windows. Every duplicate is compared once more: if its other copy has changed, it goes back to its place.`,
    ),
    acts,
  );
  d.showModal();
}
async function haulAway() {
  C.state = 'emptying';
  WORK.busy = true;
  const was = SUM.drives,
    all = C.in.children.length,
    bytes = SUM.skip.bytes;
  words3(['Emptying the bin', 'Duplicates are compared once more first. Many small files take a while.'], []);
  let bad,
    saved = 0,
    freed = 0;
  C.onProgress = p => {
    const f = p.done / Math.max(1, p.all);
    level(bytes * (1 - f));
    $('#say p').textContent = `${size(p.done)} of ${size(p.all)} deleted.`;
    while (C.in.children.length > Math.ceil(all * (1 - f)) && C.in.children.length > 1) C.in.lastChild.remove();
  };
  try {
    ({ freed, saved } = await ask('empty'));
  } catch (e) {
    bad = e.message;
  }
  C.onProgress = null;
  WORK.busy = false;
  await catchUp();
  if (S.scene !== 'clean') return;
  C.state = 'done';
  if (bad) {
    level(SUM.skip.bytes);
    return words3(
      ['The bin is not empty yet', dot(bad)],
      [
        ['Back to the house', leaveScene],
        ['Try again', haulAway, true],
      ],
    );
  }
  C.in.replaceChildren();
  C.piles.className = 'piles free1';
  C.piles.replaceChildren(el('b', '', size(freed)), el('span', '', 'free again'));
  C.sum.replaceChildren();
  C.tub.classList.toggle('away', !SUM.skip.n);
  gauge(was);
  words3(
    [
      `${size(freed)} free again`,
      saved
        ? `${many(saved, 'file')} went back to ${saved === 1 ? 'its' : 'their'} place, because the other copy has changed since.`
        : 'If you open an old project again, npm install or pip install brings its libraries back.',
    ],
    [goOn()],
  );
}

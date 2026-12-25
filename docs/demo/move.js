'use strict';
// The real move of one box, shown as a trip from its old address to its new one.
const LIVE = { moved: {}, waiting: { n: 0, bytes: 0 } };
const many = (n, one, more = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : more}`;
const size = bytes => gb(bytes / 2 ** 20);
const dialog = (id, title) => {
  const d = el('dialog');
  d.id = id;
  d.setAttribute('aria-labelledby', title);
  d.className = 'sheet';
  body.append(d);
  return d;
};
const trip = dialog('trip', 'trip-title'),
  T = { b: null, busy: false };
/// Every answer that changed something carries the new list of moves.
async function act(what, b, more) {
  const d = await ask(what, { path: b.path, ...more });
  if (d.moved) LIVE.moved = d.moved;
  if (d.waiting) LIVE.waiting = d.waiting;
  return d;
}

function sketch(b) {
  const r = room[b.room];
  trip.style.setProperty('--c', r.c);
  trip.classList.remove('many', 'lots', 'there');
  trip.replaceChildren();
  T.title = el('h2');
  T.title.id = 'trip-title';
  T.scene = el('div', 'scene');
  const place = (cls, head, at) => {
    const e = el('div', 'place ' + cls);
    e.append(el('b', '', head), el('code', '', at), el('div', 'spot'));
    return e;
  };
  T.old = place('old', 'Now', b.path);
  T.new = place('new', `${r.name}, ${b.shelf}`, b.to);
  T.road = el('div', 'road');
  T.link = el('span', 'link', 'Link to the new address');
  T.old.append(T.link);
  T.bar = el('div', 'bar');
  T.bar.append(el('i'));
  T.bar.hidden = true;
  T.items = [el('span', 'load crate', b.label)];
  T.scene.append(T.old, T.road, T.new);
  T.say = el('p', 'said');
  T.say.setAttribute('aria-live', 'polite');
  T.acts = el('div', 'acts');
  trip.append(T.title, T.scene, T.bar, T.say, T.acts);
}
function load(c) {
  for (const [n, name, cls] of [
    [c.claude, 'Claude chat', ''],
    [c.codex, 'Codex chat', ' cx'],
    [c.copilot, 'Copilot chat', ' cp'],
  ])
    if (n) T.items.push(el('span', 'load chat' + cls, many(n, name)));
}
const settle = there => {
  trip.classList.toggle('there', there);
  T.old.firstChild.textContent = there ? 'Old address' : 'Now';
  (there ? T.new : T.old).querySelector('.spot').append(...T.items);
};
// Each load drives along the road by itself: first the folder, then its chats.
async function drive(there) {
  const from = T.items.map(i => i.getBoundingClientRect());
  settle(there);
  await Promise.all(
    T.items.map((e, i) => {
      const a = from[i],
        z = e.getBoundingClientRect(),
        x = a.left - z.left,
        y = a.top - z.top;
      return e
        .animate([{ translate: `${x}px ${y}px` }, { translate: `${x * 0.5}px ${y * 0.5 - 34}px`, offset: 0.5 }, { translate: '0 0' }], {
          duration: still ? 1 : 1000,
          delay: still ? 0 : i * 420,
          easing: 'cubic-bezier(.5, 0, .2, 1)',
          fill: 'backwards',
        })
        .finished.catch(() => {});
    }),
  );
}
const button = ([t, f, main]) => {
  const e = el('button', main === true ? 'main' : main || '', t);
  e.onclick = f;
  return e;
};
function choose(...list) {
  T.acts.replaceChildren(...list.map(button));
  T.acts.querySelector('.main')?.focus({ focusVisible: false });
}
const shut = ['Close', () => trip.close()],
  other = b => [
    'Not the right room?',
    () => {
      trip.close();
      where(b);
    },
    'quiet',
  ];
const between = b => b.path[0] !== b.to[0],
  halt = [
    'Stop',
    e => {
      e.target.disabled = true;
      ask('stop');
    },
  ];
Host.on('progress', p => {
  if (C.onProgress) return C.onProgress(p);
  if (!T.bar) return;
  T.bar.hidden = false;
  T.bar.firstChild.style.width = Math.min(100, (p.done / Math.max(1, p.all)) * 100) + '%';
  T.say.textContent = `Copying and comparing ${size(p.done)} of ${size(p.all)}. You can stop at any time.`;
});

async function go(b) {
  if (S.busy || T.busy || (!b.room && !b.stay)) return;
  $('#card').hidden = true;
  if (b.stay) return stays(b);
  T.b = b;
  sketch(b);
  const m = LIVE.moved[b.path];
  if (!trip.open) trip.showModal();
  if (m) {
    load(m);
    settle(true);
    return arrived(b, m);
  }
  settle(false);
  T.title.textContent = `Move ${b.label} for real?`;
  T.say.textContent = 'Looking inside…';
  choose(other(b), shut);
  let c;
  try {
    c = await ask('check', { path: b.path });
  } catch (e) {
    return stuck(b, [e.message]);
  }
  if (T.b !== b || !trip.open) return;
  if (c.near) {
    b.to = c.dst;
    T.new.firstChild.textContent = room[b.room].name;
    T.new.querySelector('code').textContent = b.to;
  }
  load(c);
  settle(false);
  if (!c.ok) return stuck(b, c.why);
  if (c.pro) return needsPro(b, c);
  const n = c.claude + c.codex + c.copilot;
  T.say.textContent =
    `${many(c.files, 'file')}, ${size(c.bytes)}. ${n ? `Its ${n === 1 ? 'chat comes' : 'chats come'} along, so you can carry on where you stopped. ` : ''}` +
    (c.copy
      ? `It goes to drive ${b.to[0]}:, so it is copied and every byte is compared. The old copy stays on ${b.path[0]}: until you delete it.`
      : 'A hidden link stays at the old address, so nothing that uses it breaks. You can put it back any time.') +
    (c.near ? ` It goes straight into ${room[b.room].name} without a shelf, because the names inside are long.` : '') +
    (opens(b) ? ` ${openTo(b)}` : '');
  choose(other(b), shut, ['Move it for real', () => real(b), true]);
}
const dot = w => w.replace(/\.?$/, '.');
/// Your own user folder is closed for other accounts. A second drive usually is not.
const opens = b => !!INFO.others && b.path[0] === INFO.system && b.to[0] !== INFO.system,
  openTo = b => `Other people with an account on this PC can open folders on ${b.to[0]}:, but not in your user folder on ${b.path[0]}:.`;
function stuck(b, why) {
  T.bar.hidden = true;
  T.title.textContent = `${b.label} cannot move yet`;
  T.say.textContent = why.map(dot).join(' ');
  choose(other(b), shut, ['Check again', () => go(b), true]);
}
async function real(b) {
  if (T.busy) return;
  T.busy = true;
  T.title.textContent = `Moving ${b.label}`;
  T.say.textContent = 'Do not open the folder until this is done.';
  choose(...(between(b) ? [halt] : []));
  try {
    const m = (await act('move', b)).move;
    T.bar.hidden = true;
    await drive(true);
    mark();
    draw();
    arrived(b, m);
    lookOld();
  } catch (e) {
    stuck(b, [e.message]);
  }
  T.busy = false;
}
function arrived(b, m) {
  const n = (m.claude || 0) + (m.codex || 0) + (m.copilot || 0),
    code = b.room === 'projects' && INFO.editor;
  T.title.textContent = `${b.label} has moved`;
  T.say.textContent = m.claude
    ? `Open it in ${INFO.editor ?? 'your editor'} and look at the Claude chat list: your old ${m.claude === 1 ? 'chat' : 'chats'} should be there. It may ask if you trust the folder, because its address is new.`
    : m.codex
      ? 'Your Codex chats still open, because the old address leads to the new one.'
      : 'It works from its new address, and the old address still leads to it.';
  const open = what => async () => {
    try {
      await ask(what, { path: b.path });
      if (n && what === 'open') T.say.textContent = `${INFO.editor} is opening. If a chat is missing, close it and press Put it back.`;
    } catch (e) {
      T.say.textContent = dot(e.message);
    }
  };
  choose(
    ['Put it back', () => home(b)],
    shut,
    code ? [`Open in ${INFO.editor}`, open('open'), true] : ['Open the folder', open('show'), true],
  );
}
async function home(b) {
  if (T.busy) return;
  T.busy = true;
  choose(...(between(b) ? [halt] : []));
  T.title.textContent = `Putting ${b.label} back`;
  T.say.textContent = 'Do not open the folder until this is done.';
  try {
    await act('back', b);
    T.bar.hidden = true;
    await drive(false);
    mark();
    draw();
    lookOld();
    T.title.textContent = `${b.label} is back`;
    T.say.textContent = 'Everything is where it was, chats included.';
    choose(['Move it again', () => go(b)], [...shut, true]);
  } catch (e) {
    T.bar.hidden = true;
    T.title.textContent = `${b.label} has not moved back`;
    T.say.textContent = dot(e.message);
    choose(shut, ['Try again', () => home(b), true]);
  }
  T.busy = false;
}
trip.addEventListener('cancel', e => {
  if (T.busy) e.preventDefault();
});
trip.addEventListener('close', () => comeHome());

// ---- a whole room: the same move, one box after the other ----
const movable = b => !!b.room && !b.stay,
  queue = r => r.boxes.filter(movable),
  waiting = r =>
    queue(r)
      .filter(b => !LIVE.moved[b.path])
      .sort((a, b) => !!a.failed - !!b.failed); // what just failed goes last
const top3 = b =>
  [HOME, AI].find(h => h && b.to.toLowerCase().startsWith(h.toLowerCase() + '\\')) === AI ? AI : HOME + '\\' + room[b.room].name;
function sketchRoom(r, list) {
  sketch({ ...list[0], room: r.id });
  trip.classList.add('many');
  trip.classList.toggle('lots', list.length > 24);
  T.b = r;
  T.list = list;
  T.old.querySelector('code').textContent = (n => (n === 1 ? 'One place' : `${n} different places`))(
    new Set(list.map(b => parent(b.path))).size,
  );
  T.new.firstChild.textContent = r.name;
  T.new.querySelector('code').textContent = [...new Set(list.map(top3))].join(' and ');
  T.items = list.map(b => {
    const e = el('span', 'load mini', b.label);
    e.title = b.path;
    e.box = b;
    return e;
  });
  T.link.textContent = 'Links to the new addresses';
  sort();
}
// Each box stands where it really is.
function sort() {
  const [o, n] = [T.old, T.new].map(p => p.querySelector('.spot'));
  for (const e of T.items) (LIVE.moved[e.box.path] ? n : o).append(e);
  trip.classList.toggle(
    'there',
    T.items.every(e => LIVE.moved[e.box.path]),
  );
  T.old.firstChild.textContent = trip.classList.contains('there') ? 'Old addresses' : 'Now';
}
async function hop(e, put = sort) {
  // Its place may scroll and would cut it off, so a twin flies across while the box itself is already there.
  const a = e.getBoundingClientRect();
  put();
  e.scrollIntoView({ block: 'nearest' });
  const z = e.getBoundingClientRect(),
    x = a.left - z.left,
    y = a.top - z.top,
    twin = e.cloneNode(true);
  twin.classList.add('flying');
  Object.assign(twin.style, { left: z.left + 'px', top: z.top + 'px', width: z.width + 'px' });
  trip.append(twin);
  e.style.visibility = 'hidden';
  await twin
    .animate([{ translate: `${x}px ${y}px` }, { translate: `${x * 0.5}px ${y * 0.5 - 40}px`, offset: 0.5 }, { translate: '0 0' }], {
      duration: still ? 1 : 520,
      easing: 'cubic-bezier(.45, 0, .25, 1)',
    })
    .finished.catch(() => {});
  twin.remove();
  e.style.visibility = '';
}
async function goRoom(r) {
  if (S.busy || T.busy) return;
  $('#card').hidden = true;
  const list = queue(r);
  if (!list.length) return;
  sketchRoom(r, list);
  if (!trip.open) trip.showModal();
  const todo = waiting(r);
  if (!todo.length) return ready(r);
  T.title.textContent = `Move ${r.name} for real?`;
  choose(shut);
  const no = [],
    pro = [],
    near = [];
  let files = 0,
    bytes = 0,
    chats = 0,
    copies = 0;
  T.fit = [];
  for (const [i, b] of todo.entries()) {
    T.say.textContent = `Looking inside ${b.label}, ${i + 1} of ${todo.length}. Nothing moves yet.`;
    try {
      const c = await ask('check', { path: b.path });
      if (c.near) {
        b.to = c.dst;
        near.push(b.label);
      }
      if (c.ok && c.pro) pro.push(b);
      else if (c.ok) {
        T.fit.push(b);
        files += c.files;
        bytes += c.bytes;
        chats += c.claude + c.codex + c.copilot;
        if (c.copy) copies += c.bytes;
      } else no.push([b, c.why[0]]);
    } catch (e) {
      no.push([b, e.message]);
    }
    if (T.b !== r || !trip.open) return;
  }
  for (const b of [...no.map(x => x[0]), ...pro]) T.items.find(e => e.box === b).classList.add('no');
  T.say.textContent =
    (T.fit.length
      ? `${many(T.fit.length, 'folder')}, ${many(files, 'file')}, ${size(bytes)}. ${chats ? `${many(chats, 'AI chat')} ${chats === 1 ? 'comes' : 'come'} along. ` : ''}Nothing gets deleted, and you can put it all back. ${copies > 2 ** 28 ? `${size(copies)} of it goes to another drive, which takes a while. ` : ''}${T.fit.some(opens) ? openTo(T.fit.find(opens)) + ' ' : ''}${near.length ? `${near.length > 2 ? `${near.length} folders` : near.join(' and ')} ${near.length === 1 ? 'goes' : 'go'} straight into ${r.name} without a shelf, because the names inside are long. ` : ''}`
      : '') +
    tell(no) +
    (pro.length ? `${many(pro.length, 'project')} with AI chats ${pro.length === 1 ? 'waits' : 'wait'} for Moving Day Pro.` : '');
  if (!T.fit.length && no.length)
    T.title.textContent = no.length === 1 ? `${no[0][0].label} cannot move yet` : `${no.length} folders cannot move yet`;
  if (T.fit.length)
    choose(shut, [`Move ${T.fit.length === 1 ? 'it' : `all ${T.fit.length}`} for real`, () => haul(r, T.fit, 'move'), true]);
  else choose(shut, ['Check again', () => goRoom(r), true]);
}
// Folders that stay for the same reason share one sentence.
function tell(no) {
  const why = new Map();
  for (const [b, w] of no) why.set(w, [...(why.get(w) || []), b.label]);
  const all = [...why],
    rest = all.slice(2).reduce((n, [, l]) => n + l.length, 0);
  return (
    all
      .slice(0, 2)
      .map(
        ([w, l]) =>
          `${l.length > 2 ? `${l[0]} and ${l.length - 1} more` : l.join(' and ')} ${l.length === 1 ? 'stays' : 'stay'}: ${dot(w)} `,
      )
      .join('') + (rest ? `${rest} more ${rest === 1 ? 'stays' : 'stay'} too. ` : '')
  );
}
async function haul(r, list, what) {
  if (T.busy) return;
  T.busy = true;
  T.stop = false;
  const no = [],
    back = what === 'back';
  let same = false;
  choose([
    'Stop after this one',
    e => {
      T.stop = true;
      e.target.disabled = true;
    },
  ]);
  let n = 0;
  for (const b of list) {
    if (T.stop) break;
    T.title.textContent = `${back ? 'Putting back' : 'Moving'} ${b.label}, ${++n} of ${list.length}`;
    T.say.textContent = 'Do not open these folders until this is done.';
    const e = T.items.find(e => e.box === b);
    e.classList.remove('no');
    e.classList.add('now');
    e.scrollIntoView({ block: 'nearest' });
    try {
      await act(what, b);
      e.classList.remove('now');
      b.failed = false;
      T.bar.hidden = true;
      await hop(e);
    } catch (x) {
      T.bar.hidden = true;
      no.push([b, x.message]);
      b.failed = true;
      e.classList.replace('now', 'no');
    }
    if (n === 3 && no.length === 3 && list.length > 3 && no.every(x => x[1] === no[0][1])) {
      same = true;
      break;
    } // the others would fail in the same way
  }
  T.busy = false;
  mark();
  draw();
  lookOld();
  if (!back && !no.length && !waiting(r).length) return ready(r);
  const left = back ? T.list.filter(b => LIVE.moved[b.path]) : waiting(r);
  T.title.textContent =
    back && !left.length
      ? `${r.name}: everything is back`
      : !back && left.length === T.list.length
        ? 'Nothing has moved'
        : `${many(left.length, 'folder')} ${back ? 'not back yet' : 'still to move'}`;
  T.say.textContent =
    (same ? 'The first three failed in the same way, so I stopped. ' : '') + tell(no) ||
    (left.length ? 'You stopped here. Everything already done stays done.' : 'Every folder is where it was.');
  if (left.length) choose(shut, ['Go on', () => (back ? haul(r, homeward(), 'back') : goRoom(r)), true]);
  else choose([...shut, true]);
}
const homeward = () => T.list.filter(b => LIVE.moved[b.path]).sort((a, b) => (LIVE.moved[a.path].id < LIVE.moved[b.path].id ? 1 : -1));
function ready(r) {
  T.title.textContent = `${r.name} is ready`;
  const n = T.list.length;
  T.say.textContent = `${many(n, 'folder')} ${n === 1 ? 'is' : 'are'} in one place now: ${T.new.querySelector('code').textContent}. The old addresses still lead there, through hidden links.`;
  choose([n === 1 ? 'Put it back' : `Put all ${n} back`, () => haul(r, homeward(), 'back')], shut, [
    'Open the folder',
    () =>
      ask('show', { path: T.list[0].path, room: true }).catch(e => {
        T.say.textContent = dot(e.message);
      }),
    true,
  ]);
}

// ---- old copies that wait on the drive they came from ----
const copies1 = () => `Delete old copies on ${INFO.system ?? 'C'}: (${size(LIVE.waiting.bytes)})`;
function letGo() {
  const w = LIVE.waiting,
    d = $('#small') ?? dialog('small', 'small-title');
  d.replaceChildren(
    el('h2', '', `Delete ${size(w.bytes)} of old copies?`),
    el(
      'p',
      'said',
      `${w.n === 1 ? 'One folder' : `${w.n} folders`} went to another drive, and the old ${w.n === 1 ? 'copy is' : 'copies are'} still on the first one. Open a few of the moved folders before you delete ${w.n === 1 ? 'it' : 'them'}. This deletes for good and does not go through the bin.`,
    ),
  );
  d.firstChild.id = 'small-title';
  const acts = el('div', 'acts');
  acts.append(
    button(['Keep them for now', () => d.close(), true]),
    button([
      `Delete ${w.n === 1 ? 'the old copy' : `the ${w.n} old copies`}`,
      async e => {
        e.target.disabled = true;
        try {
          const r = await ask('letgo');
          LIVE.waiting = r.waiting;
          d.close();
          mark();
          draw();
          await catchUp();
          $('#say p').textContent =
            `${size(r.freed)} is free again. ` +
            (r.stay?.length
              ? `The old ${r.stay.length === 1 ? 'copy' : 'copies'} of ${r.stay.slice(0, 3).join(', ')}${r.stay.length > 3 ? ` and ${r.stay.length - 3} more` : ''} ${r.stay.length === 1 ? 'stays' : 'stay'}, because many files are missing at the new place. `
              : '') +
            $('#say p').textContent;
        } catch (x) {
          d.querySelector('.said').textContent = dot(x.message);
        }
      },
    ]),
  );
  d.append(acts);
  d.showModal();
}
// A good first one: small, and with a chat to prove that it came along. After that, whole rooms: photos first, they have no chats to lose.
const first = () =>
  boxes
    .filter(b => movable(b) && !LIVE.moved[b.path] && b.path[0] === b.to[0] && b.mb < 2000)
    .sort((a, b) => !!b.chats?.Claude - !!a.chats?.Claude || a.mb - b.mb)[0];
// Everything has really moved: from then on the app shows the house, and the pile is only a memory.
const lived = () => Object.keys(LIVE.moved).length > 0 && !ROOMS.some(r => waiting(r).length);
function comeHome() {
  if (!lived() || S.mode !== 'today' || S.busy || T.busy) return;
  S.mode = 'plan';
  S.compare = false;
  for (const r of ROOMS) if (r.boxes.length) S.done.add(r.id);
  draw(
    new Map([...boxes].sort((a, b) => ROOMS.indexOf(room[a.room]) - ROOMS.indexOf(room[b.room]) || a.i - b.i).map((b, i) => [b, i * 8])),
  );
}
function offer(btn, main) {
  const any = Object.keys(LIVE.moved).length,
    r = ['photos', 'learning', 'papers', 'college', 'projects', 'work'].map(id => room[id]).find(r => waiting(r).length),
    f = first();
  if (!any && f) btn('Try one folder first', () => go(f));
  if (r) btn(any ? `Move ${r.name} for real` : `Start with ${r.name} (${many(waiting(r).length, 'folder')})`, () => goRoom(r), main);
  else if (old().length) btn('Tidy the old folders', sweepUp, main);
}
// ---- somebody who only wants to move one project, with its chats ----
const talks = b => Object.values(b.chats ?? {}).reduce((a, n) => a + n, 0),
  projects1 = () => boxes.filter(b => b.room === 'projects' && movable(b) && !LIVE.moved[b.path]);
function pickOne() {
  if (S.busy || T.busy) return;
  const h = el('h2', '', 'Which project?'),
    rows = el('div', 'rows'),
    acts = el('div', 'acts');
  h.id = 'door-title';
  for (const b of projects1().sort((a, b) => talks(b) - talks(a) || b.t - a.t)) {
    const e = el('button', 'one pick'),
      t = el('span', 'txt'),
      n = talks(b);
    t.append(el('b', '', b.label), el('code', '', b.path));
    e.append(t, el('em', '', n ? many(n, 'AI chat') : ''));
    e.onclick = () => {
      door.close();
      go(b);
    };
    rows.append(e);
  }
  acts.append(button(['Close', () => door.close(), true]));
  door.replaceChildren(
    h,
    el(
      'p',
      'said',
      'Its AI chats come along, and you can put it back. Projects you used lately are not in the list: they stay where they are.',
    ),
    rows,
    acts,
  );
  door.showModal();
  rows.scrollTop = 0;
}
function mark() {
  body.classList.add('live');
  for (const b of boxes) b.el.classList.toggle('real', !!LIVE.moved[b.path] || b.stay === 'home'); // a tick: it stands where it belongs
  for (const r of ROOMS) {
    const q = queue(r).filter(b => LIVE.moved[b.path]).length;
    r.sub.textContent = HOME + '\\' + r.name + (q ? `, ${q} of ${queue(r).length} moved for real` : '');
  }
  const n = Object.values(LIVE.moved).filter(m => !m.named).length,
    note = $('#note');
  note.replaceChildren(
    n ? `${many(n, 'folder')} moved. ` : 'Nothing has moved yet. ',
    n ? '' : el('b', '', 'Click a box to move it for real.'),
  );
  if (LIVE.waiting.n)
    note.append(
      button([
        copies1(),
        () => {
          if (!S.busy && !T.busy) letGo();
        },
      ]),
    );
  if (old().length && ROOMS.some(r => waiting(r).length)) note.append(button(['Tidy the old folders', sweepUp]));
}

'use strict';
// The top of the drive: what somebody sees when they open it. Everything here can be dragged to where it should go, or clicked.
const Y = { list: [], state: '' },
  GROUP = { Installers: 'Installers', Family: 'Family' };
const YZ = [
  ['Installers', 'Setup files, in one folder', '#43c59a'],
  ['Family', 'Folders of other people, untouched', '#ff8fb8'],
  ['room', 'Into your house', '#ffc933'],
  ['hide', 'They stay at their address, and programs still find them', '#c2d3e0'],
];
SCENES.yard = {
  open() {
    Y.state = 'choose';
    Y.list = beside().map(x => ({ ...x, was: x.to }));
    lay();
    this.say();
  },
  say() {
    if (Y.state === 'done' || Y.state === 'busy') return;
    if (!Y.list.length) return words3([`Drive ${yardOf()} is tidy`, `${many(SUM.now, 'thing')} in sight.`], [goOn()]);
    const n = Y.list.filter(x => x.to !== 'stay').length,
      q = Y.list.filter(x => x.ask && x.to === 'stay').length;
    words3(
      [
        `This is how drive ${yardOf()} will look`,
        `Drag a folder to another place, or click it. ${Y.list.some(x => x.tool) ? 'Folders of programs stay, because the programs look for them there.' : ''}${q ? ` ${q === 1 ? 'One is' : `${q} are`} marked with a question mark: whose ${q === 1 ? 'is it' : 'are they'}?` : ''} Nothing gets deleted, and old addresses keep working.`,
      ],
      [
        ['Back to the house', leaveScene],
        [n ? 'Do it' : 'Leave them here', settle2, true],
      ],
    );
  },
};
const zoneOf = x => (ROOMS.some(r => r.id === x.to) ? 'room' : x.to),
  may = (x, z) => z === 'stay' || z === 'hide' || !x.tool;
const future = () => {
  const away = Y.list.filter(x => !x.done && x.to !== 'stay'),
    have = new Set(YARD.things.filter(x => x.group).map(x => x.group));
  return SUM.now - away.length + ['Installers', 'Family'].filter(g => away.some(x => x.to === g) && !have.has(GROUP[g])).length;
};
function lay() {
  wall.replaceChildren();
  const win = el('div', 'explorer'),
    bar = el('div', 'titlebar'),
    top = el('div', 'zone sight');
  top.dataset.z = 'stay';
  Y.big = el('p', 'big');
  bar.append(el('span', '', `Drive ${yardOf()}`), el('i'), el('i'), el('i'));
  win.append(bar, top);
  const low = el('div', 'zones');
  const zones = { stay: top };
  for (const [z, what, c] of YZ) {
    const e = (zones[z] = el('div', 'zone'));
    e.dataset.z = z;
    e.style.setProperty('--c', c);
    const h = el('h3');
    if (GROUP[z]) {
      const i = el('input');
      i.value = GROUP[z];
      i.maxLength = 30;
      i.spellcheck = false;
      i.setAttribute('aria-label', 'Name of this folder');
      i.oninput = () => {
        GROUP[z] = i.value.trim() || z;
        fillSight();
      };
      h.append(i);
    } else h.textContent = z === 'room' ? 'Your house' : 'Hidden in Explorer';
    e.append(h, el('small', '', what));
    low.append(e);
  }
  for (const e of Object.values(zones)) {
    e.ondragover = v => {
      if (Y.drag && may(Y.drag, e.dataset.z)) {
        v.preventDefault();
        e.classList.add('over');
      }
    };
    e.ondragleave = () => e.classList.remove('over');
    e.ondrop = v => {
      v.preventDefault();
      e.classList.remove('over');
      const x = Y.drag;
      if (!x) return;
      if (e.dataset.z === 'room' && zoneOf(x) !== 'room') whose(x);
      else if (e.dataset.z !== 'room') put(x, e.dataset.z);
    };
  }
  Y.zones = zones;
  for (const x of Y.list) {
    const c = (x.el = el('button', 'thing1'));
    c.draggable = true;
    c.title = x.path;
    c.ondragstart = v => {
      if (Y.state !== 'choose') return v.preventDefault();
      Y.drag = x;
      v.dataTransfer.effectAllowed = 'move';
      v.dataTransfer.setData('text/plain', x.name);
      wall.classList.add('drag');
      for (const [z, e] of Object.entries(zones)) e.classList.toggle('shut', !may(x, z));
    };
    c.ondragend = () => {
      Y.drag = null;
      wall.classList.remove('drag');
      for (const e of Object.values(zones)) e.classList.remove('shut', 'over');
    };
    c.onclick = () => {
      if (Y.state === 'choose') whose(x);
    };
  }
  wall.append(Y.big, win, low);
  fillSight();
  for (const x of Y.list) place1(x);
}
function fillSight() {
  const top = Y.zones.stay;
  top.querySelectorAll('.given').forEach(e => e.remove());
  const give = (n, cls) => {
    const e = el('span', 'thing1 given ' + cls, n);
    top.prepend(e);
  };
  const have = YARD.things.filter(x => x.group).map(x => x.group);
  for (const g of new Set([...have, ...['Installers', 'Family'].filter(g => Y.list.some(x => x.to === g)).map(g => GROUP[g])]))
    give(g, 'group');
  for (const x of YARD.things.filter(x => x.house)) give(x.name, 'home1');
  Y.big.replaceChildren(
    el('b', '', Y.state === 'choose' ? SUM.now : SUM.before || SUM.now),
    ' things in sight become ',
    el('b', 'to', future()),
  );
}
function place1(x) {
  const z = zoneOf(x);
  x.el.textContent = x.name;
  x.el.append(
    el(
      'small',
      '',
      x.ask && x.to === 'stay'
        ? 'Whose is it?'
        : x.tool
          ? 'a program'
          : z === 'room'
            ? `into ${room[x.to].name}`
            : x.to !== 'stay' && !x.files
              ? 'empty'
              : '',
    ),
  );
  x.el.classList.toggle('ask', x.ask && x.to === 'stay');
  Y.zones[z].append(x.el);
}
function put(x, to) {
  if (!may(x, ROOMS.some(r => r.id === to) ? 'room' : to)) return;
  x.to = to;
  const a = x.el.getBoundingClientRect();
  place1(x);
  fillSight();
  const z = x.el.getBoundingClientRect();
  x.el.animate([{ translate: `${a.left - z.left}px ${a.top - z.top}px` }, { translate: '0 0' }], {
    duration: still ? 1 : 350,
    easing: 'cubic-bezier(.45, 0, .25, 1)',
  });
  SCENES.yard.say();
}
function whose(x) {
  const h = el('h2', '', x.name),
    say = el(
      'p',
      'said',
      `${x.path}. ${x.tool ? 'A program looks for it at this address, so it cannot move. If you hide it in Explorer, the program still finds it.' : `${many(x.files, 'file')}${x.files >= 4000 ? ' or more' : ''}, ${size(x.bytes)}.`}`,
    ),
    doors = el('div', 'doors'),
    acts = el('div', 'acts');
  h.id = 'door-title';
  const add = (t, c, to) => {
    const e = button([
      t,
      () => {
        door.close();
        put(x, to);
      },
    ]);
    e.style.setProperty('--c', c);
    if (x.to === to) e.setAttribute('aria-current', 'true');
    doors.append(e);
  };
  if (!x.tool) {
    for (const [g, , c] of YZ.slice(0, 2)) add(GROUP[g], c, g);
  }
  add('Hide it in Explorer', '#c2d3e0', 'hide');
  if (!x.tool) for (const r of ROOMS) add(r.name, r.c, r.id);
  acts.append(
    button([
      'Leave it in sight',
      () => {
        door.close();
        x.ask = false;
        put(x, 'stay');
      },
    ]),
    button(['Close', () => door.close(), true]),
  );
  door.replaceChildren(h, say, doors, acts);
  door.showModal();
}
async function settle2() {
  Y.state = 'busy';
  for (const x of Y.list) x.el.draggable = false;
  for (const i of wall.querySelectorAll('input')) i.disabled = true;
  const before = SUM.now;
  const no = await each(
    [...Y.list],
    async x => {
      x.el.classList.add('now');
      try {
        YARD = await ask('place', { path: x.path, to: GROUP[x.to] ?? x.to });
        x.done = true;
        x.el.classList.add('real');
        await wait(170);
      } catch (e) {
        x.el.classList.add('no');
        x.el.querySelector('small').textContent = dot(e.message);
        throw e;
      } finally {
        x.el.classList.remove('now');
      }
    },
    (x, n, all) => `${x.name}: ${n} of ${all}`,
  );
  let bad;
  try {
    again(await ask('look'));
  } catch (e) {
    bad = e.message;
  }
  await catchUp();
  Y.state = 'done';
  if (S.scene !== 'yard') return;
  Y.big.replaceChildren(el('b', '', before), ' things in sight became ', el('b', 'to', SUM.now));
  words3(
    [
      before === SUM.now ? 'Nothing has changed' : `Drive ${yardOf()}: ${before} things became ${SUM.now}`,
      no.length
        ? tell(no.map(([x, w]) => [{ label: x.name }, w]))
        : bad
          ? dot(bad)
          : WORK.stop
            ? 'You stopped here. Everything already done stays done.'
            : 'Open the drive in Explorer to see it. Programs still find their folders at the same address.',
    ],
    [['Put it all back', unyard], no.length || WORK.stop ? ['Go on', () => scene('yard'), true] : goOn()],
  );
}
async function unyard() {
  words3(['Putting it back', 'One moment.'], []);
  WORK.busy = true;
  let bad;
  try {
    YARD = await ask('unyard');
  } catch (e) {
    bad = e.message;
  }
  WORK.busy = false;
  await catchUp();
  if (bad) words3(['Not everything is back', dot(bad)], [['Back to the house', leaveScene, true]]);
  else scene('yard');
}

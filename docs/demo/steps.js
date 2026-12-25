'use strict';
// The whole job in four steps: move, name, clean, home. The path at the top shows where you are, and the footer always offers the next one.
let SUM = {
    moved: 0,
    named: 0,
    freed: 0,
    skip: { n: 0, bytes: 0 },
    before: 0,
    now: 0,
    lit: false,
    drives: [],
    chats: 0,
    folders: 0,
    from: 0,
  },
  YARD = { things: [], hidden: [], grouped: [] };
const SCENES = {},
  WORK = { busy: false, stop: false },
  wall = el('section');
wall.id = 'wall';
wall.hidden = true;
stage.append(wall);
const leaf = p => p.slice(p.lastIndexOf('\\') + 1),
  count = n => n.toLocaleString('en');
const beside = () => YARD.things.filter(x => !x.house && !x.group && !x.chosen),
  tagged = () =>
    boxes.filter(b => (b.tag != null || b.group) && (LIVE.moved[b.path] || b.stay === 'home') && !/\\Older copies\\/i.test(b.to));
const yardOf = () => [...new Set(YARD.things.map(x => x.path[0].toUpperCase()))].join(' and ') || 'D';
const DID = {
  move: () => lived() && !old().length && !beside().length,
  name: () => lived() && !tagged().length,
  clean: () => !SUM.skip.n && (SUM.freed > 0 || C.clear),
  home: () => SUM.lit,
};
const STEPS = [
  ['move', 'Move'],
  ['name', 'Name'],
  ['clean', 'Clean'],
  ['home', 'Home'],
].map(([id, name], i) => {
  const e = el('button');
  e.append(el('i', '', i + 1), el('span', '', name));
  e.onclick = () => (id === 'move' ? leaveScene() : scene(id));
  $('#path').append(e);
  return { id, name, el: e, n: i + 1 };
});
function drawPath() {
  $('#path').hidden = !boxes.length;
  const at = S.scene === 'yard' ? 'move' : (S.scene ?? (next4()?.step || (lived() ? 'home' : 'move')));
  for (const s of STEPS) {
    const did = DID[s.id]();
    s.el.classList.toggle('did', did);
    s.el.firstChild.textContent = did ? '✓' : s.n;
    // Cleaning out works at any time. Names and the evening need folders that have moved.
    s.el.disabled = s.id === 'name' ? !lived() && !tagged().length : s.id === 'home' && !lived();
    s.el.title = s.el.disabled ? (s.id === 'name' ? 'After the first folders have moved' : 'When every box is in its room') : '';
    if (s.id === at) s.el.setAttribute('aria-current', 'step');
    else s.el.removeAttribute('aria-current');
  }
}
/// The first thing that is still to do. Null when everything is done.
function next4() {
  if (!lived()) return null;
  const n = tagged().length,
    b = beside().length;
  if (old().length)
    return {
      step: 'move',
      head: 'Every box is in its room',
      text: 'Now the old folders: some are empty, and a few loose files are left in others.',
      button: 'Tidy the old folders',
      go: sweepUp,
    };
  if (b)
    return {
      step: 'move',
      head: 'What still stands around your house',
      text: `${many(SUM.now, 'thing')} ${SUM.now === 1 ? 'is' : 'are'} in sight when you open drive ${yardOf()}. Setup files and other people’s folders can go into one folder each.`,
      button: `Tidy the top of drive ${yardOf()}`,
      go: () => scene('yard'),
    };
  if (n) {
    const x = tagged().find(b => b.tag);
    return {
      step: 'name',
      head: 'Next: names that say what is inside',
      text:
        `${many(n, 'folder')} ${n === 1 ? 'has a name that says' : 'have names that say'} little.` +
        (x ? ` “${leaf(goes(x))}” could be “${x.tag}”.` : ''),
      button: 'Give them clear names',
      go: () => scene('name'),
    };
  }

  if (!DID.clean())
    return SUM.skip.n
      ? {
          step: 'clean',
          head: `${size(SUM.skip.bytes)} waits in the bin`,
          text: 'Take it back out, or empty the bin and get the space back.',
          button: 'Go to the bin',
          go: () => scene('clean'),
        }
      : {
          step: 'clean',
          head: 'Next: what nobody needs',
          text: 'Libraries of old projects, temporary files, duplicate photos, empty folders. I look, you decide.',
          button: 'Clean out',
          go: () => scene('clean'),
        };
  if (!SUM.lit)
    return {
      step: 'home',
      head: 'Moved, named and cleaned',
      text: 'One thing is left: switch on the lights.',
      button: 'Switch on the lights',
      go: () => scene('home'),
    };
  return null;
}
function onward(text, btn) {
  const s = next4(),
    odd = boxes.find(b => !b.room && !b.stay);
  if (odd) btn(`Choose a room for ${odd.label}`, () => where(odd));
  if (s) {
    text(s.head, s.text);
    btn(s.button, s.go, true);
    return;
  }
  text(
    'Your folders are tidy',
    'Click a room to step inside, or something new on the left to see where it goes. New files still land in Downloads and on the Desktop, so look again once a month.',
  );
  if (LIVE.waiting.n) btn(copies1(), letGo, 'quiet');
  btn('Open my house', openHouse);
  btn('Home in the evening', () => scene('home'), true);
}
const openHouse = () =>
  ask('house').catch(e => {
    $('#say p').textContent = dot(e.message);
  });

// ---- a scene takes the place of the house ----
async function scene(id) {
  if (S.busy || T.busy || WORK.busy || looking) return;
  $('#card').hidden = true;
  if (S.scene && SCENES[S.scene].leave) SCENES[S.scene].leave();
  if (!S.scene) S.from = lived() ? null : { mode: S.mode, open: S.open, compare: S.compare, done: new Set(S.done) };
  S.mode = 'plan';
  S.open = null;
  S.compare = false;
  S.scene = id;
  for (const r of ROOMS) if (r.boxes.length) S.done.add(r.id);
  wall.replaceChildren();
  wall.className = id;
  wall.scrollTop = 0;
  draw();
  await SCENES[id].open();
}
function leaveScene() {
  if (WORK.busy || !S.scene) return;
  SCENES[S.scene].leave?.();
  S.scene = null;
  if (S.from && !lived()) Object.assign(S, S.from); // back to the pile or the plan, whichever it was
  S.from = null;
  wall.replaceChildren();
  draw();
}
/// What is done, and what stands around the house? Asked again after every step.
async function catchUp() {
  try {
    if (lived()) YARD = await ask('yard');
    SUM = await ask('sums');
    if (!S.busy) draw();
  } catch {}
}
/// One after the other, with a stop button. Says what went wrong, by reason.
async function each(list, f, saying) {
  WORK.busy = true;
  WORK.stop = false;
  const no = [];
  let n = 0;
  $('#acts').replaceChildren(
    button([
      'Stop after this one',
      e => {
        WORK.stop = true;
        e.target.disabled = true;
      },
    ]),
  );
  for (const x of list) {
    if (WORK.stop) break;
    $('#say h2').textContent = saying(x, ++n, list.length);
    $('#say p').textContent = 'Do not open these folders until this is done.';
    try {
      await f(x);
    } catch (e) {
      no.push([x, e.message]);
    }
  }
  WORK.busy = false;
  return no;
}
const words3 = (text, btns) => {
  $('#say h2').textContent = text[0];
  $('#say p').textContent = text[1];
  $('#acts').replaceChildren(...btns.map(button));
};
const sizeOf = n => (n > 0 ? size(n) : 'nothing');
const goOn = () => {
  const s = next4();
  return s
    ? [s.button, () => (s.step === 'move' && s.go === sweepUp ? (leaveScene(), sweepUp()) : s.go()), true]
    : [lived() ? 'Back to the house' : 'Back to my folders', leaveScene, true];
};
addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.scene && !document.querySelector('dialog[open]')) leaveScene();
});

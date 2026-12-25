'use strict';
// Name tags: every folder with a name that says little hangs here on a rail, with a clear name to put on it.
const N = { list: [], state: '' };
SCENES.name = {
  open() {
    N.state = 'choose';
    N.list = tagged().map(b => {
      const was = leaf(goes(b));
      return {
        b,
        was,
        know: b.tag !== '',
        on: b.tag !== '',
        name: b.tag || (b.tag === '' ? '' : (b.tag ?? was)),
        group: b.group && b.group !== b.shelf ? b.group : null,
      };
    });
    hang();
    this.say();
  },
  say() {
    const n = N.list.filter(ready1).length,
      ask1 = N.list.filter(x => !x.know).length;
    if (N.state === 'done' || N.state === 'busy') return;
    if (!N.list.length)
      return words3(
        [
          'Every name is clear',
          SUM.named
            ? `${many(SUM.named, 'folder')} got a new one here. You can put the old ones back in Settings.`
            : 'I have nothing to suggest.',
        ],
        [goOn()],
      );
    words3(
      [
        N.list.length === 1 ? 'A clear name for one folder' : `Clear names for ${N.list.length} folders`,
        `Change any name, or untick it to keep the old one.${ask1 ? ` ${ask1 === 1 ? 'One is' : `${ask1} are`} for you: I cannot tell what is inside.` : ''} Old addresses and AI chats keep working.`,
      ],
      [
        ['Back to the house', leaveScene],
        n
          ? [`Put on ${n === 1 ? 'the new name' : `${n} new names`}`, pin, true]
          : ['Keep all names as they are', () => settle1(true), true],
      ],
    );
  },
};
const ready1 = x => x.on && !x.done && x.name.trim() && (x.name.trim() !== x.was || x.group);
function hang() {
  const part = (title, c, list, note) => {
    if (!list.length) return;
    const s = el('section', 'rail'),
      h = el('h3', '', title);
    s.style.setProperty('--c', c);
    if (note) h.append(el('small', '', note));
    const g = el('div', 'pegs');
    s.append(h, g);
    for (const x of list) {
      const p = el('div', 'peg'),
        t = (x.el = el('div', 'tag' + (x.know ? '' : ' mine'))),
        i = (x.input = el('input')),
        k = el('button', 'tick', '✓'),
        low = el('small');
      t.style.setProperty('--r', ((hash(x.was) % 5) - 2) * 0.55 + 'deg');
      i.value = x.name;
      i.classList.toggle('long', x.name.length > 19);
      i.maxLength = 60;
      i.spellcheck = false;
      i.setAttribute('aria-label', `New name for ${x.was}`);
      i.placeholder = 'What is in it?';
      k.title = 'Untick to keep the old name';
      k.setAttribute('aria-label', `Give ${x.was} a new name`);
      const show = () => {
        k.setAttribute('aria-pressed', x.on);
        t.classList.toggle('off', !x.on && (x.know || !x.name));
        if (N.state === 'choose') SCENES.name.say();
      };
      i.oninput = () => {
        x.name = i.value;
        i.classList.toggle('long', x.name.length > 19);
        if (!x.know) x.on = !!i.value.trim();
        show();
      };
      i.onkeydown = e => {
        if (e.key === 'Enter') i.blur();
      };
      k.onclick = () => {
        x.on = !x.on;
        if (x.on && !x.name) i.focus();
        show();
      };
      if (x.know) low.textContent = x.group ? `${x.b.tagWhy ? x.b.tagWhy + ', ' : ''}on the shelf ${x.group}` : (x.b.tagWhy ?? '');
      else
        low.append(
          button([
            'Look inside',
            () =>
              ask('show', { path: x.b.path }).catch(e => {
                low.append(' ' + dot(e.message));
              }),
            'link1',
          ]),
          ` ${gb(x.b.mb)}${x.b.last ? `, last changed ${x.b.last}` : ''}`,
        );
      t.title = goes(x.b);
      t.append(el('span', 'was', x.was), i, low, k);
      p.append(t);
      g.append(p);
      show();
    }
    wall.append(s);
  };
  part(
    'Only you know these',
    '#fff',
    N.list.filter(x => !x.know),
    'Leave one empty to keep its old name',
  );
  for (const r of ROOMS)
    part(
      r.name,
      r.c,
      N.list.filter(x => x.know && x.b.room === r.id),
    );
}
async function pin() {
  const todo = N.list.filter(ready1);
  N.state = 'busy';
  for (const x of N.list) {
    x.input.disabled = true;
    x.el.querySelector('.tick').disabled = true;
    if (!todo.includes(x)) x.el.classList.add('off');
  }
  const no = await each(
    todo,
    async x => {
      x.el.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
      x.el.classList.add('now');
      try {
        const d = await ask('name', { path: x.b.path, name: x.name.trim(), group: x.group });
        LIVE.moved = d.moved;
        LIVE.waiting = d.waiting;
        x.done = true;
        x.input.value = d.label;
        x.el.classList.add('new');
        await wait(130);
      } catch (e) {
        x.el.classList.add('no');
        x.el.querySelector('small').textContent = dot(e.message);
        throw e;
      } finally {
        x.el.classList.remove('now');
      }
    },
    (x, n, all) => `${x.name.trim()}: ${n} of ${all}`,
  );
  await settle1(!WORK.stop, no);
}
/// Names that stay are remembered, so that they are not asked about again.
async function settle1(all, no = []) {
  const n = N.list.filter(x => x.done).length;
  try {
    again(await ask('keep', { paths: all ? N.list.filter(x => !x.done && !no.some(y => y[0] === x)).map(x => x.b.path) : [] }));
    await catchUp();
  } catch (e) {
    return words3(['I could not finish this', dot(e.message)], [['Back to the house', leaveScene, true]]);
  }
  N.state = 'done';
  if (!n && !no.length) {
    N.list = [];
    wall.replaceChildren();
    N.state = '';
    SCENES.name.say();
    return;
  }
  if (S.scene !== 'name') return;
  words3(
    [
      n ? `${many(n, 'folder')} ${n === 1 ? 'has a clear name' : 'have clear names'}` : 'Nothing has changed',
      no.length
        ? tell(no.map(([x, w]) => [{ label: x.was }, w]))
        : WORK.stop
          ? 'You stopped here. The names already given stay.'
          : 'Each one still answers to its old name, too.',
    ],
    [...(n ? [['Put the old names back', unpin]] : []), no.length || WORK.stop ? ['Go on', () => scene('name'), true] : goOn()],
  );
}
async function unpin() {
  words3(['Putting the old names back', 'Do not open these folders until this is done.'], []);
  WORK.busy = true;
  let bad;
  try {
    again((await ask('unname')).look);
  } catch (e) {
    bad = e.message;
  }
  WORK.busy = false;
  await catchUp();
  if (bad) words3(['Not every name is back', dot(bad)], [['Back to the house', leaveScene, true]]);
  else scene('name');
}

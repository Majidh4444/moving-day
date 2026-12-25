'use strict';
// The last step: loose files get a shelf in the house, and the empty shells of the old places are hidden. Nothing is deleted.
const old = () => LIVE.places?.todo ?? [];
// Old places that cannot be swept yet, because a box without a room still stands there.
const held = () => {
  const l = LIVE.places?.held ?? [],
    who = [...new Set(l.flatMap(p => p.waits))];
  return l.length
    ? `${l.length === 1 ? l[0].name + ' waits' : l.length + ' more folders wait'} until you choose a room for ${who.length > 3 ? who.length + ' boxes with a question mark' : who.join(who.length === 2 ? ' and ' : ', ')}.`
    : '';
};
async function lookOld() {
  try {
    LIVE.places = await ask('places');
    mark();
    if (!S.busy) draw();
    await catchUp();
  } catch {}
}
const tally = l => ({ files: l.reduce((n, p) => n + p.files, 0), shells: l.filter(p => !p.open).length });
function sweepUp() {
  const list = old();
  if (S.busy || T.busy || !list.length) return;
  $('#card').hidden = true;
  const { files, shells } = tally(list),
    rooms = [...new Set(list.filter(p => p.files).map(p => p.room))];
  sketch({ room: rooms[0] ?? 'papers', shelf: '', label: '', path: '', to: '' });
  trip.classList.add('many');
  trip.classList.toggle('lots', list.length > 14);
  T.b = T.sweep = list;
  T.link.remove();
  T.old.firstChild.textContent = 'Old folders';
  T.old.querySelector('code').textContent =
    shells === list.length ? 'Only hidden links and loose files are left in them' : 'What is left in them, and what lies in the open';
  T.new.firstChild.textContent = files ? `${rooms.map(id => room[id].name).join(' and ')}, on the shelf Loose files` : 'Your house';
  T.new.querySelector('code').textContent = HOME;
  const spot = T.old.querySelector('.spot');
  for (const p of list) {
    p.shell = el('span', 'load mini shell', p.open ? p.name : p.files ? p.name : `${p.name}, empty`);
    p.shell.title = p.path;
    spot.append(p.shell);
    if (p.files) {
      p.chip = el('span', 'load mini', many(p.files, 'file'));
      p.chip.title = `${p.path} → ${p.to}`;
      spot.append(p.chip);
    }
  }
  T.title.textContent = 'Tidy what is left in the old folders?';
  T.say.textContent = [
    shells
      ? `${many(shells, 'folder')} ${shells === 1 ? 'is' : 'are'} empty now, apart from hidden links. I hide ${shells === 1 ? 'it' : 'them'}, so your drive looks tidy and the old addresses keep working.`
      : '',
    files ? `${many(files, 'loose file')} ${files === 1 ? 'gets' : 'get'} a shelf in the house, without a link at the old address.` : '',
    'Nothing gets deleted, and you can put it all back.',
    held(),
  ]
    .filter(Boolean)
    .join(' ');
  choose(shut, ['Tidy the old folders', brush, true]);
  if (!trip.open) trip.showModal();
}
async function brush() {
  if (T.busy) return;
  T.busy = true;
  choose();
  const no = [],
    list = T.sweep,
    right = T.new.querySelector('.spot'),
    done = [];
  for (const p of list) {
    T.title.textContent = `Tidying ${p.name}`;
    T.say.textContent = 'Do not open these folders until this is done.';
    p.shell.scrollIntoView({ block: 'nearest' });
    try {
      LIVE.places = await ask('sweep', { path: p.path });
      done.push(p);
      if (p.chip) {
        p.chip.textContent = `${many(p.files, 'file')} from ${p.name}`;
        await hop(p.chip, () => right.append(p.chip));
      }
      p.shell.classList.add('swept');
      if (!p.chip) await wait(260);
    } catch (e) {
      no.push([{ label: p.name }, e.message]);
      p.shell.classList.add('no');
    }
  }
  T.busy = false;
  mark();
  draw();
  catchUp();
  const { files, shells } = tally(done);
  T.title.textContent = done.length ? 'The old folders are tidy' : 'Nothing has changed';
  T.say.textContent =
    (done.length
      ? [
          shells ? `${many(shells, 'empty folder')} ${shells === 1 ? 'is' : 'are'} out of sight.` : '',
          files ? `${many(files, 'loose file')} ${files === 1 ? 'has' : 'have'} a shelf.` : '',
          no.length || held() ? '' : 'Open your house in Explorer to see the difference.',
          held(),
        ]
          .filter(Boolean)
          .join(' ') + ' '
      : '') + tell(no);
  if (done.length)
    choose(['Put it back', unbrush], shut, [
      'Open my house',
      () =>
        ask('house').catch(e => {
          T.say.textContent = dot(e.message);
        }),
      true,
    ]);
  else choose([...shut, true]);
}
async function unbrush() {
  if (T.busy) return;
  T.busy = true;
  choose();
  T.title.textContent = 'Putting it back';
  let bad;
  try {
    LIVE.places = await ask('unsweep');
  } catch (e) {
    bad = e.message;
  }
  T.busy = false;
  await lookOld();
  T.title.textContent = bad ? 'Not everything is back' : 'Everything is back';
  T.say.textContent = bad ? dot(bad) : 'The old folders are in sight again, with their loose files.';
  for (const p of T.sweep) {
    p.shell.classList.remove('swept');
    if (p.chip && !bad) p.shell.after(p.chip);
  }
  choose([...shut, true]);
}

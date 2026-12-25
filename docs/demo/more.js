'use strict';
// Everything around the picture: looking at the PC, choosing a room by hand, settings, and the key for Pro.
const again = d => {
  fill(d);
  S.busy = false;
  for (const id of [...S.done]) if (!room[id].boxes.length) S.done.delete(id);
  if (S.mode === 'plan' && lived()) for (const r of ROOMS) if (r.boxes.length) S.done.add(r.id);
  if (S.mode === 'plan' && !S.open && !S.compare) S.next = after()?.id;
  if (S.open && !room[S.open].boxes.length) S.open = null;
  draw();
};

// ---- which room? ----
const door = dialog('door', 'door-title');
function where(b) {
  if (S.busy || LIVE.moved[b.path]) return;
  $('#card').hidden = true;
  const h = el('h2', '', `Where does ${b.label} go?`);
  h.id = 'door-title';
  const say = el('p', 'said', b.path),
    doors = el('div', 'doors'),
    acts = el('div', 'acts');
  const pick = async v => {
    for (const e of door.querySelectorAll('button')) e.disabled = true;
    try {
      const d = await ask('choose', { path: b.path, room: v });
      door.close();
      again(d);
    } catch (e) {
      say.textContent = dot(e.message);
      for (const x of door.querySelectorAll('button')) x.disabled = false;
    }
  };
  for (const r of ROOMS) {
    const e = button([r.name, () => pick(r.id)]);
    e.style.setProperty('--c', r.c);
    if (b.room === r.id && !b.stay) e.setAttribute('aria-current', 'true');
    doors.append(e);
  }
  acts.append(button(['Leave it where it is', () => pick('stay')]));
  if (b.picked) acts.append(button(['Let Moving Day decide', () => pick(null)]));
  acts.append(button(['Close', () => door.close(), true]));
  door.replaceChildren(h, say, doors, acts);
  door.showModal();
}
function stays(b) {
  const d = $('#small') ?? dialog('small', 'small-title'),
    h = el('h2', '', `${b.label} stays`),
    acts = el('div', 'acts'),
    say = el('p', 'said', WHY[b.stay]);
  h.id = 'small-title';
  const at = el('code', '', b.path);
  const pick = async v => {
    try {
      const n = await ask('choose', { path: b.path, room: v });
      d.close();
      again(n);
    } catch (e) {
      say.textContent = dot(e.message);
    }
  };
  if (b.stay === 'use') acts.append(button([`Move it to ${room[b.room].name} anyway`, () => pick(b.room)]));
  if (b.stay === 'you') acts.append(button(['Let Moving Day decide', () => pick(null)]));
  if ((b.stay === 'home' && b.shelf !== 'Loose files') || b.stay === 'you')
    acts.append(
      button([
        'Choose a room',
        () => {
          d.close();
          where(b);
        },
      ]),
    );
  if (b.stay !== 'cloud')
    acts.append(
      button([
        'Open the folder',
        () =>
          ask('show', { path: b.path }).catch(e => {
            say.textContent = dot(e.message);
          }),
      ]),
    );
  acts.append(button(['Close', () => d.close(), true]));
  d.replaceChildren(h, at, say, acts);
  d.showModal();
}

// ---- looking ----
let looking = false;
async function look(first) {
  if (looking) return;
  looking = S.busy = true;
  $('#card').hidden = true;
  S.done.clear();
  S.mode = 'today';
  S.open = S.last = S.scene = null;
  wall.replaceChildren();
  wall.hidden = true;
  S.compare = false;
  body.className = 'looking';
  $('#path').hidden = true;
  $('#boxes').replaceChildren();
  $('#flow').replaceChildren();
  $('#run').hidden = true;
  $('#compare').hidden = true;
  $('#steps').hidden = true;
  $('#note').textContent = '';
  $('#acts').replaceChildren();
  $('#say h2').textContent = 'Looking at your PC';
  $('#say p').textContent = 'I read names, sizes and dates. Nothing is changed.';
  $('#glass').hidden = false;
  try {
    const d = await ask('look');
    $('#glass').hidden = true;
    looking = false;
    fill(d);
    return d;
  } catch (e) {
    $('#glass').hidden = true;
    looking = false;
    S.busy = false;
    $('#say h2').textContent = 'I could not look at this PC';
    $('#say p').textContent = dot(e.message);
    $('#acts').replaceChildren(button(['Try again', () => arrive(), true]));
  }
}
Host.on('looking', p => {
  if (!looking) return;
  $('#glass b').textContent = p.files.toLocaleString('en');
  $('#glass code').textContent = p.now;
});
/// Your own boxes land on the floor, the first drive first.
async function arrive(leave) {
  const d = await look();
  if (!d) return;
  S.next = after()?.id;
  S.busy = true;
  draw();
  $('#acts').replaceChildren();
  const all = $('#boxes'),
    order = [...boxes].sort((a, b) => a.path[0].localeCompare(b.path[0]) || b.mess.y - a.mess.y),
    delay = new Map(order.map((b, i) => [b, 80 + i * 13]));
  all.classList.add('hold');
  for (const b of boxes) {
    b.el.style.setProperty('--d', '0ms');
    b.el.style.setProperty('--y', b.mess.y - stage.clientHeight - 120);
  }
  all.offsetHeight;
  all.classList.replace('hold', 'fall');
  draw(delay);
  await wait(order.length * 13 + 600);
  all.classList.remove('fall');
  S.busy = false;
  draw();
  if (lived()) {
    await wait(500);
    comeHome();
    await catchUp();
  } else await catchUp(); // the bin may still be full from the last time
  $('#acts .main')?.focus({ preventScroll: true, focusVisible: false });
  if (d.shelves?.length)
    $('#say p').textContent =
      `An older version had put ${d.shelves.length === 1 ? 'one of my own shelves' : `${d.shelves.length} of my own shelves`} in the wrong place (${d.shelves.join(', ')}). ${d.shelves.length === 1 ? 'It is' : 'They are'} back, with everything in ${d.shelves.length === 1 ? 'it' : 'them'}. ` +
      $('#say p').textContent;
  if (d.held?.length) $('#say p').textContent = d.held.map(dot).join(' ') + ' ' + $('#say p').textContent;
  if (d.repaired) $('#say p').textContent = `The last move was cut off, so I put ${d.repaired} back. ` + $('#say p').textContent;
}

// ---- two names, once ----
const names = dialog('names', 'names-title');
const field = (label, value, hint) => {
  const l = el('label', 'field'),
    i = el('input');
  i.value = value ?? '';
  i.placeholder = hint;
  i.maxLength = 80;
  i.spellcheck = false;
  l.append(el('span', '', label), i);
  l.input = i;
  return l;
};
function askNames() {
  return new Promise(done => {
    const h = el('h2', '', 'Two names help me sort'),
      a = field('Your college or school', INFO.school, 'For example: Amity'),
      b = field('Where you work', INFO.work, 'For example: Acme'),
      acts = el('div', 'acts'),
      form = el('form');
    h.id = 'names-title';
    form.method = 'dialog';
    let sent = false;
    const go = async save => {
      if (sent) return;
      sent = true;
      try {
        INFO = {
          ...INFO,
          ...(await ask('names', save ? { school: a.input.value, work: b.input.value } : { school: INFO.school, work: INFO.work })),
        };
      } catch {}
      names.close();
      done();
    };
    const yes = button([
        'Look at my PC',
        e => {
          e.preventDefault();
          go(true);
        },
        true,
      ]),
      no = button([
        'Skip',
        e => {
          e.preventDefault();
          go(false);
        },
      ]);
    no.type = 'button';
    acts.append(no, yes);
    form.onsubmit = e => {
      e.preventDefault();
      go(true);
    };
    form.append(a, b, acts);
    names.oncancel = e => {
      e.preventDefault();
      go(false);
    };
    names.replaceChildren(
      h,
      el('p', 'said', 'So that folders with these names go to the right room. Leave a field empty if you like. The names stay on this PC.'),
      form,
    );
    names.showModal();
    a.input.focus();
  });
}

// ---- Pro ----
function needsPro(b, c) {
  const n = c.claude + c.codex + c.copilot;
  T.title.textContent = `${b.label} has ${many(n, 'AI chat')}`;
  T.say.textContent =
    'Moving a project alone would make its chats disappear from the list, so it stays. Moving Day Pro takes the chats along, in one click, and brings them back just the same.';
  choose(
    shut,
    [
      'I have a key',
      () => {
        trip.close();
        settings(true);
      },
    ],
    ...(INFO.shop ? [['See Moving Day Pro', () => ask('link', { to: 'shop' }), true]] : []),
  );
}

// ---- settings ----
const sheet = dialog('settings', 'settings-title');
function settings(key) {
  if (T.busy || WORK.busy || looking) return;
  const h = el('h2', '', 'Settings');
  h.id = 'settings-title';
  const acts = el('div', 'acts'),
    say = el('p', 'told');
  say.setAttribute('aria-live', 'polite');
  const row = (t, ...x) => {
      const r = el('div', 'row');
      r.append(el('h3', '', t));
      const c = el('div');
      c.append(...x);
      r.append(c);
      return r;
    },
    busy = f => async e => {
      say.textContent = '';
      e.target.disabled = true;
      try {
        await f();
      } catch (x) {
        say.textContent = dot(x.message);
      }
      e.target.disabled = false;
    };
  const a = field('College or school', INFO.school, 'Not set'),
    b = field('Work', INFO.work, 'Not set'),
    addr = el('code', '', HOME || 'Chosen after the first look');
  const move = button([
    'Choose another place',
    busy(async () => {
      const d = await ask('home');
      if (d.boxes) {
        addr.textContent = d.home;
        again(d);
        say.textContent = 'The plan uses the new place. Folders that have already moved stay where they are.';
      }
    }),
  ]);
  move.disabled = !HOME;
  const save = button([
    'Save and look again',
    busy(async () => {
      INFO = { ...INFO, ...(await ask('names', { school: a.input.value, work: b.input.value })) };
      sheet.close();
      land.hidden = true;
      arrive();
    }),
  ]);
  const code = field('Key', '', 'MD2-…'),
    use = button([
      'Use this key',
      busy(async () => {
        const d = await ask('key', { key: code.input.value });
        INFO = { ...INFO, ...d };
        if (sheet.open) settings();
      }),
    ]);
  const plan =
    INFO.plan === 'early'
      ? [el('p', '', 'Early access: everything is included, also moving projects with their AI chats.')]
      : INFO.plan === 'pro'
        ? [
            el(
              'p',
              '',
              `Moving Day Pro${!INFO.owner ? '' : INFO.owner.startsWith('key ') ? ', ' + INFO.owner : ', for ' + INFO.owner}. Thank you.`,
            ),
          ]
        : [
            el('p', '', 'Free: everything except moving projects together with their AI chats.'),
            code,
            use,
            ...(INFO.shop ? [button(['See Moving Day Pro', () => ask('link', { to: 'shop' })])] : []),
          ];
  const report = button([
    'Copy a report',
    busy(async () => {
      await ask('report');
      say.textContent = 'Copied. It has version numbers and the last error, and no folder names.';
    }),
  ]);
  const to = (text, to) => button([text, busy(() => ask('link', { to }))]);
  acts.append(button(['Close', () => sheet.close(), true]));
  sheet.replaceChildren(
    h,
    row('Your house', addr, move),
    row('Names that help me sort', a, b, save),
    ...(LIVE.places?.swept
      ? [
          row(
            'Old places',
            el(
              'p',
              '',
              [
                LIVE.places.hidden ? `${many(LIVE.places.hidden, 'empty folder')} ${LIVE.places.hidden === 1 ? 'is' : 'are'} hidden.` : '',
                LIVE.places.files
                  ? `${many(LIVE.places.files, 'loose file')} ${LIVE.places.files === 1 ? 'is' : 'are'} on the shelf Loose files.`
                  : '',
              ]
                .filter(Boolean)
                .join(' '),
            ),
            button([
              'Put them back',
              busy(async () => {
                try {
                  LIVE.places = await ask('unsweep');
                } finally {
                  await lookOld();
                }
                if (sheet.open) settings();
              }),
            ]),
          ),
        ]
      : []),
    ...(YARD.hidden.length + YARD.grouped.length
      ? [
          row(
            'Around your house',
            el(
              'p',
              '',
              [
                YARD.grouped.length ? `${many(YARD.grouped.length, 'folder')} grouped.` : '',
                YARD.hidden.length ? `${YARD.hidden.join(', ')} hidden, at the same address.` : '',
              ]
                .filter(Boolean)
                .join(' '),
            ),
            button([
              'Put them back',
              busy(async () => {
                YARD = await ask('unyard');
                await catchUp();
                if (sheet.open) settings();
              }),
            ]),
          ),
        ]
      : []),
    ...(lived() && (SUM.named || boxes.length)
      ? [
          row(
            'Names',
            el('p', '', SUM.named ? `${many(SUM.named, 'folder')} got a clear name.` : 'No folder has a new name yet.'),
            ...(SUM.named
              ? [
                  button([
                    'Put the old names back',
                    busy(async () => {
                      again((await ask('unname')).look);
                      await catchUp();
                      if (sheet.open) settings();
                    }),
                  ]),
                ]
              : []),
            ' ',
            button([
              'Suggest names again',
              busy(async () => {
                again(await ask('tags'));
                sheet.close();
                scene('name');
              }),
            ]),
          ),
        ]
      : []),
    ...(SUM.skip.n
      ? [
          row(
            'The bin',
            el('p', '', `${size(SUM.skip.bytes)} wait there. Nothing in it is deleted yet.`),
            button([
              'Go to the bin',
              () => {
                sheet.close();
                scene('clean');
              },
            ]),
          ),
        ]
      : boxes.length
        ? [
            row(
              'Clean out',
              el('p', '', SUM.freed ? `${size(SUM.freed)} freed so far.` : 'Nothing thrown out yet.'),
              button([
                'Look again',
                () => {
                  sheet.close();
                  scene('clean');
                },
              ]),
            ),
          ]
        : []),
    row(
      'Your version',
      el('p', '', `Moving Day ${INFO.version ?? ''}.${INFO.old ? ' It is more than a week old, so there may be a newer one.' : ''}`),
      ...(INFO.site ? [to('Is there a newer version?', 'update')] : []),
      ...plan,
    ),
    row(
      'Make it better',
      el(
        'p',
        '',
        INFO.site
          ? 'The first two open a page in your browser. It shows what you are about to send, and nothing leaves before you send it yourself.'
          : 'A report has version numbers and the last error, and no folder names.',
      ),
      ...(INFO.site ? [to('Tell me how it went', 'feedback'), ' ', to('Something went wrong', 'problem'), ' '] : []),
      report,
    ),
    row(
      'Privacy',
      el(
        'p',
        '',
        'Moving Day never goes online. It reads names, sizes and dates of folders, the title in a README to suggest a name, and which folder a chat belongs to. Only the clean-out opens more: it compares files of the same size, looks into ZIP files, and reads which files Python installed, so that nothing of yours is thrown out. In a chat it only looks for the folder it belongs to.',
      ),
    ),
    say,
    acts,
  );
  if (!sheet.open) sheet.showModal();
  if (key) code.input.focus();
}
$('#gear').onclick = () => settings();

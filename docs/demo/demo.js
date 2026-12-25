'use strict';
// The make-believe side of Moving Day: answers every question of the page, with Alex's folders. Nothing here touches a PC.
window.DEMO = (() => {
  const pc = window.ALEX,
    fast = matchMedia('(prefers-reduced-motion: reduce)').matches,
    nap = ms => new Promise(r => setTimeout(r, fast ? 0 : ms)),
    copy = x => JSON.parse(JSON.stringify(x));
  const first = copy(pc.boxes),
    moved = {},
    info = {
      version: '1.3.1',
      web: 'majidh4444.github.io/moving-day',
      get: true,
      asked: true,
      school: 'Northfield',
      work: 'Acme',
      workShelf: 'Acme',
      plan: 'early',
      owner: null,
      shop: '',
      site: '',
      editor: 'VS Code',
      system: 'C',
      home: pc.home,
    };
  let waiting = { n: 0, bytes: 0 },
    halt = false,
    n = 0;
  const find = p => pc.boxes.find(b => b.path === p),
    NAMES = { photos: 'Photos', projects: 'Projects', college: 'College', learning: 'Learning', papers: 'Papers', work: 'Work' },
    SHELF = { photos: 'Albums', projects: 'Code', college: 'Coursework', learning: 'Courses', papers: 'Documents', work: 'Acme' };
  const seen = () =>
      copy({ home: pc.home, ai: pc.ai, system: 'C', boxes: pc.boxes, moved, waiting, places: places(), held: [], others: false }),
    chats = b => ({ claude: b.chats?.Claude ?? 0, codex: b.chats?.Codex ?? 0, copilot: b.chats?.Copilot ?? 0 }),
    crosses = b => b.path[0] !== b.to[0];
  // An old place is a folder that all of its boxes have left. Alex's drive has a rental contract lying in the open, too.
  const swept = [],
    up = p => p.slice(0, p.lastIndexOf('\\')),
    LEFT = { new: 4, code: 0, hackathon: 2, backup: 0, Northfield: 3 };
  function places() {
    const from = [...new Set(Object.keys(moved).map(up))].filter(
      p => p.startsWith('D:\\') && !pc.boxes.some(b => !moved[b.path] && b.path.startsWith(p + '\\')) && !p.startsWith(pc.home),
    );
    const all = from.map(p => {
      const name = p.split('\\').pop(),
        files = LEFT[name] ?? 0,
        r = name === 'Northfield' ? 'college' : 'papers';
      return {
        path: p,
        name,
        files,
        room: files ? r : undefined,
        to: files ? `${pc.home}\\${NAMES[r]}\\Loose files\\${name}` : undefined,
        open: false,
      };
    });
    if (from.length)
      all.push({ path: 'D:\\', name: 'Drive D', files: 1, room: 'papers', to: `${pc.home}\\Papers\\Loose files\\Drive D`, open: true });
    return {
      todo: all.filter(p => !swept.some(s => s.path === p.path)),
      held: [],
      hidden: swept.filter(p => !p.open).length,
      files: swept.reduce((n, p) => n + p.files, 0),
      swept: swept.length,
    };
  }
  // What stands around the house, and what nobody needs. Alex has a few programs, an old disk image, and a sister.
  const GB = 2 ** 30,
    YARD0 = [
      ['Steam', 'stay', 'a program keeps its things here', 1, 38, 9120],
      ['Docker', 'stay', 'a program keeps its things here', 1, 21, 2],
      ['VMs', 'stay', 'a program keeps its things here', 1, 44, 6],
      ['.pnpm-store', 'stay', 'a program keeps its things here', 1, 1.2, 9999],
      ['old_models', 'hide', 'it is empty', 0, 0, 0],
      ['Setups', 'Installers', 'setup files', 0, 9.4, 61],
      ['ISOs', 'Installers', 'setup files', 0, 6.1, 2],
      ['drivers_new', 'Installers', 'setup files', 0, 0.4, 14],
      ['Mia', 'stay', 'I do not know whose this is', 0, 3.3, 812],
      ['temp2', 'stay', 'I do not know whose this is', 0, 0.1, 9],
    ].map(([name, to, why, tool, g, files]) => ({
      path: 'D:\\' + name,
      name,
      to,
      why,
      tool: !!tool,
      ask: to === 'stay' && !tool,
      bytes: g * GB,
      files,
      house: false,
      group: null,
      chosen: false,
    }));
  let yard = copy(YARD0),
    hid = [],
    grouped = [],
    named = 0,
    back = [],
    lit = false,
    freed = 0,
    skip = [],
    junk = [];
  const things = () =>
      copy([
        ...(Object.keys(moved).length ? [{ path: pc.home, name: pc.home.split('\\').pop(), house: true, to: 'stay' }] : []),
        ...[...new Set(grouped.map(g => g.group))].map(g => ({ path: 'D:\\' + g, name: g, group: g, to: 'stay', chosen: true })),
        ...yard,
      ]),
    around = () => ({ things: things(), hidden: [...hid], grouped: copy(grouped) });
  const JUNK = () =>
    [
      [
        'parts',
        'Weather app',
        'not used since March 2025',
        'To use it again: npm install',
        1,
        2.1,
        1,
        'D:\\Home\\Projects\\Web and apps\\Weather app',
      ],
      ['parts', 'Chat bot', 'not used since May 2024', 'To use it again: pip install -r requirements.txt', 1, 3.4, 1],
      ['parts', 'Snake game', 'not used since January 2023', 'To use it again: npm install', 1, 0.8, 1],
      ['temp', 'Temporary files', 'older than a week', 'Nothing needs them', 1, 2.6, 41],
      ['temp', 'npm downloads', 'packages that npm keeps', 'npm downloads what it needs again', 1, 1.1, 1],
      ['copies', '212 files in Lisbon', 'also in the same folder', 'The other copy stays', 1, 1.7, 212],
      [
        'copies',
        '96 files in Phone backup',
        'also in Lisbon and Birthday',
        'The other copy stays. Maybe you sorted these on purpose, so look first',
        0,
        1.2,
        96,
      ],
      ['unpacked', 'lecture-slides.zip', 'everything in it is also in lecture-slides', 'Its content stays, unpacked', 1, 0.9, 1],
      ['unpacked', 'icons-pack.zip', 'everything in it is also in icons-pack', 'Its content stays, unpacked', 1, 0.3, 1],
      ['setups', 'ubuntu-22.04.iso', 'installs a program', 'Download it again when you need it', 0, 4.6, 1],
      ['setups', 'VideoEditor_setup_8.1.exe', 'installs a program', 'Download it again when you need it', 0, 1.4, 1],
      ['left', '23 empty folders', 'nothing in them', 'Nothing gets lost', 1, 0, 23],
      ['left', '9 leftover files', 'Office and Windows forgot to delete them', 'Nothing needs them', 1, 0.001, 9],
    ].map(([kind, label, why, again, tick, g, n, where], i) => ({
      id: kind + i,
      kind,
      label,
      why,
      again,
      tick: !!tick,
      bytes: Math.round(g * GB),
      files: n * 40,
      n,
      some: [label],
      where,
    }));
  const inSkip = () => ({
      n: skip.reduce((s, j) => s + j.n, 0),
      things: skip.length,
      bytes: skip.reduce((s, j) => s + j.bytes, 0),
      files: skip.reduce((s, j) => s + j.files, 0),
      stuck: false,
    }),
    sight = () => things().length;
  const sums = () => ({
    moved: Object.keys(moved).length,
    named,
    freed,
    skip: inSkip(),
    files: 0,
    before: 11,
    now: sight(),
    lit,
    drives: [
      { name: 'C', free: 61 * GB, all: 237 * GB },
      { name: 'D', free: 48 * GB + freed, all: 238 * GB },
    ],
    chats: pc.boxes.reduce((s, b) => s + Object.values(b.chats ?? {}).reduce((a, n) => a + n, 0), 0),
    folders: pc.boxes.length,
    from: new Set(first.map(b => up(b.path))).size,
  });
  async function carry(b, tell) {
    halt = false;
    if (!crosses(b)) return nap(500);
    for (let i = 1; i <= 14; i++) {
      await nap(90);
      if (halt) throw Error('You stopped it, and nothing has changed');
      tell('progress', { done: (b.bytes * i) / 14, all: b.bytes });
    }
  }
  const kept = [],
    gone = new Set();
  return {
    now: location.hash === '#now', // the website goes straight to the boxes
    async ask(what, d, tell) {
      const b = d?.path && find(d.path);
      switch (what) {
        case 'start':
          return copy(info);
        case 'names':
          Object.assign(info, { school: d.school, work: d.work, asked: true });
          return copy(info);
        case 'look':
          for (let i = 1; i <= 16; i++) {
            await nap(95);
            const x = pc.boxes[(i * 7) % pc.boxes.length];
            tell('looking', { files: Math.round(214300 * (i / 16) ** 1.6), now: x.path });
          }
          return seen();
        case 'check':
          await nap(120);
          return { ok: true, pro: false, copy: crosses(b), why: [], files: b.files, bytes: b.bytes, ...chats(b) };
        case 'move':
          await carry(b, tell);
          moved[b.path] = { id: String(++n).padStart(4, '0'), src: b.path, dst: b.to, files: b.files, bytes: b.bytes, ...chats(b) };
          if (crosses(b)) waiting = { n: waiting.n + 1, bytes: waiting.bytes + b.bytes };
          return copy({ move: moved[b.path], moved, waiting });
        case 'back':
          await carry(b, tell);
          delete moved[b.path];
          if (crosses(b)) waiting = { n: Math.max(0, waiting.n - 1), bytes: Math.max(0, waiting.bytes - b.bytes) };
          return copy({ moved, waiting });
        case 'stop':
          halt = true;
          return null;
        case 'letgo': {
          const freed = waiting.bytes;
          waiting = { n: 0, bytes: 0 };
          return copy({ freed, stay: [], waiting });
        }
        case 'choose': {
          const old = first.find(x => x.path === b.path);
          Object.assign(b, copy(old));
          b.picked = d.room != null;
          if (d.room === 'stay') Object.assign(b, { stay: 'you', to: b.path });
          else if (d.room && (d.room !== old.room || old.stay)) {
            b.room = d.room;
            b.stay = null;
            b.shelf = SHELF[d.room];
            delete b.family;
            b.to = [pc.home, NAMES[d.room], b.shelf, b.path.split('\\').pop()].join('\\');
          }
          return seen();
        }
        case 'places':
          return places();
        case 'sweep': {
          const p = places().todo.find(p => p.path === d.path);
          if (!p) throw Error('There is nothing left to sweep here');
          await nap(350);
          swept.push(p);
          return places();
        }
        case 'unsweep':
          await nap(500);
          swept.length = 0;
          return places();
        case 'name': {
          await nap(140);
          const old = copy(b),
            dir = up(b.to),
            to = [d.group && b.shelf === 'AI' ? dir + '\\' + d.group : dir, d.name].join('\\');
          back.push([
            b.path,
            { label: old.label, to: old.to, shelf: old.shelf, tag: old.tag, tagWhy: old.tagWhy, group: old.group },
            moved[b.path]?.dst,
          ]);
          b.label = d.name;
          b.to = to;
          if (d.group) b.shelf = d.group;
          delete b.tag;
          delete b.tagWhy;
          delete b.group;
          if (moved[b.path]) moved[b.path].dst = to;
          named++;
          return copy({ path: b.path, label: b.label, to, shelf: b.shelf, stay: b.stay, moved, waiting });
        }
        case 'keep':
          for (const p of d.paths ?? []) {
            const b = find(p);
            kept.push([b, b.tag, b.group]);
            delete b.tag;
            delete b.group;
          }
          return seen();
        case 'tags':
          for (const [b, t, g] of kept.splice(0)) {
            if (t != null) b.tag = t;
            if (g) b.group = g;
          }
          return seen();
        case 'unname': {
          await nap(500);
          const n = named;
          for (const [p, o, dst] of back.splice(0).reverse()) {
            const b = find(p);
            for (const k in o)
              if (o[k] === undefined) delete b[k];
              else b[k] = o[k];
            if (moved[p]) moved[p].dst = dst;
          }
          named = 0;
          return { n, look: seen() };
        }
        case 'yard':
          return around();
        case 'place': {
          const x = yard.find(x => x.path === d.path);
          await nap(220);
          if (d.to === 'stay') {
            x.chosen = true;
            x.ask = false;
            return around();
          }
          yard = yard.filter(y => y !== x);
          if (d.to === 'hide') hid.push(x.name);
          else if (NAMES[d.to]) {
            pc.boxes.push({
              name: x.name,
              label: x.name,
              room: d.to,
              shelf: SHELF[d.to],
              stay: null,
              last: 'March 2024',
              t: 0,
              files: x.files,
              bytes: x.bytes,
              mb: x.bytes / 2 ** 20,
              path: x.path,
              to: [pc.home, NAMES[d.to], SHELF[d.to], x.name].join('\\'),
            });
            first.push(copy(pc.boxes.at(-1)));
            moved[x.path] = { id: String(++n).padStart(4, '0'), src: x.path, dst: pc.boxes.at(-1).to, files: x.files, bytes: x.bytes };
          } else grouped.push({ name: x.name, group: d.to });
          return around();
        }
        case 'unyard':
          await nap(500);
          yard = copy(YARD0).filter(x => !moved[x.path]);
          hid = [];
          grouped = [];
          return around();
        case 'junk':
          for (let i = 1; i <= 14; i++) {
            await nap(110);
            tell('sniffing', { folders: Math.round(3180 * (i / 14) ** 1.3), now: pc.boxes[(i * 11) % pc.boxes.length].to });
          }
          junk = JUNK().filter(j => !gone.has(j.label) && !skip.some(s => s.label === j.label));
          return copy({ items: junk, noList: 1, busy: 3, yours: 1, skip: inSkip() });
        case 'throw': {
          await nap(160);
          const j = junk.find(j => j.id === d.id);
          junk = junk.filter(x => x !== j);
          skip.push(j);
          return copy({ bytes: j.bytes, skip: inSkip() });
        }
        case 'unthrow':
          await nap(d?.id ? 200 : 500);
          skip = d?.id ? skip.filter(j => j.id !== d.id) : [];
          return copy({ items: skip, skip: inSkip() });
        case 'bin':
          return copy({ items: skip, skip: inSkip() });
        case 'empty': {
          const all = inSkip().bytes;
          for (let i = 1; i <= 16; i++) {
            await nap(110);
            tell('progress', { done: (all * i) / 16, all });
          }
          freed += all;
          for (const j of skip) gone.add(j.label);
          skip = [];
          return copy({ freed: all, saved: 0, skip: inSkip() });
        }
        case 'sums':
          return sums();
        case 'lit':
          lit = true;
          return sums();
        case 'get':
          window.top.location.href = new URL('../index.html#get', location.href).href;
          return null;
        case 'picture':
          if (d.how === 'copy') throw Error('In the app, this copies the picture');
          {
            const a = document.createElement('a');
            a.href = d.data;
            a.download = 'Moving Day.png';
            a.click();
          }
          return null;
        case 'open':
        case 'show':
        case 'house':
          throw Error('In the app, this opens the folder on your PC');
        case 'home':
          throw Error('In the app, you choose any folder on your PC');
        case 'report':
          throw Error('In the app, this copies a short report for support');
      }
      throw Error('The demo cannot do that');
    },
  };
})();

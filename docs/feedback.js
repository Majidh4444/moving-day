'use strict';
// The app opens this page with a few numbers behind the #. A browser never sends that part to a server.
// Nothing here goes anywhere: the page writes a message, and the visitor posts it.
(() => {
  const $ = id => document.getElementById(id);
  const from = new URLSearchParams(location.hash.slice(1));
  const problem = from.get('problem') === '1';
  const { repo, tweet } = document.body.dataset;

  const count = key => {
    const n = Number(from.get(key));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  };
  const size = bytes => (bytes >= 2 ** 30 ? (bytes / 2 ** 30).toFixed(1) + ' GB' : Math.round(bytes / 2 ** 20) + ' MB');
  const plain = (text, most) =>
    text
      .replace(/[^\S ]+/g, ' ')
      .trim()
      .slice(0, most);

  const version = /^\d+\.\d+\.\d+$/.test(from.get('v') ?? '') ? from.get('v') : '';
  const windows = ['10', '11'].includes(from.get('win')) ? from.get('win') : '';
  const did = [
    count('moved') && `${count('moved')} moved`,
    count('named') && `${count('named')} renamed`,
    count('freed') >= 2 ** 20 && `${size(count('freed'))} cleaned out`,
    count('unsure') && `${count('unsure')} it was not sure about`,
  ].filter(Boolean);
  const numbers = [version && `Moving Day ${version}`, windows && `Windows ${windows}`, did.length && `Folders: ${did.join(', ')}`]
    .filter(Boolean)
    .join(' · ');
  const error = problem ? plain(from.get('error') ?? '', 300) : '';

  if (problem) {
    document.title = 'Something went wrong: Moving Day';
    $('title').textContent = 'What went wrong?';
    $('lead').textContent = 'Tell me what you did, what you expected, and what happened instead.';
    $('ask').textContent = 'What happened?';
  }
  for (const f of document.querySelectorAll('[data-for]')) f.hidden = f.id === 'why' || (f.dataset.for === 'problem') !== problem;
  if (numbers) {
    $('numbers').hidden = false;
    $('numbers').lastElementChild.textContent = `Add this: ${numbers}`;
  }

  const chosen = name => document.querySelector(`input[name=${name}]:checked`)?.value ?? '';

  // A wrong room or name is a new sorting rule: the kind of folder helps, its private name does not.
  const ASK = {
    'A wrong room': 'What is in that folder, and which room is right?',
    'A wrong name': 'What is in that folder, and what should it be called?',
  };

  function parts() {
    const words = $('words').value.trim();
    const facts = !$('numbers').hidden && $('add').checked ? numbers : '';
    const away = chosen('tidy') === 'I have not tried it';
    return problem
      ? {
          answers: [
            ['Where', chosen('step')],
            ['The app said', error],
          ],
          ask: ASK[chosen('step')] ?? 'What happened',
          words,
          facts,
        }
      : {
          answers: [
            ['Did it tidy your PC?', chosen('tidy')],
            away ? ['What held you back?', chosen('why')] : ['If you could not use it any more', chosen('gone')],
            ['Would pay for', chosen('pay')],
          ],
          ask: 'What should be better',
          words,
          facts,
        };
  }

  function long(bold) {
    const { answers, ask, words, facts } = parts();
    const b = t => (bold ? `**${t}**` : t.endsWith('?') ? t : t + ':');
    const lines = answers.filter(a => a[1]).map(a => `${b(a[0])} ${a[1]}`);
    if (words) lines.push(`${b(ask)}\n${words}`);
    if (facts && (lines.length || problem)) lines.push(facts);
    return lines.join('\n\n');
  }

  function short() {
    const { answers, words, facts } = parts();
    const start = problem
      ? `Something went wrong${answers[0][1] ? ` (${answers[0][1]})` : ''}.`
      : answers
          .filter(a => a[1])
          .map(a =>
            a[0].startsWith('Did')
              ? `Did it tidy my PC? ${a[1]}.`
              : a[0].startsWith('Would')
                ? `Would pay for: ${a[1].toLowerCase()}.`
                : `${a[1]}.`,
          )
          .join(' ');
    return [start, words, facts].filter(Boolean).join('\n\n').slice(0, 275);
  }

  function draw() {
    if (!problem) {
      const away = chosen('tidy') === 'I have not tried it';
      $('why').hidden = !away;
      $('gone').hidden = away;
    }
    if (problem) $('ask').textContent = ASK[chosen('step')] ?? 'What happened?';
    const text = long(false);
    $('out').textContent = text || 'Your answers appear here.';
    $('out').classList.toggle('empty', !text);
    const title = problem ? `Problem: ${chosen('step') || 'something went wrong'}` : `How it went: ${chosen('tidy') || 'my view'}`;
    $('github').href =
      `${repo}/issues/new?${new URLSearchParams({ template: problem ? 'problem.md' : 'feedback.md', title, body: long(true) })}`;
    if (tweet) {
      $('reply').hidden = false;
      $('reply').href = `https://x.com/intent/post?${new URLSearchParams({ in_reply_to: tweet, text: short() })}`;
    }
  }

  $('form').addEventListener('input', draw);
  $('form').addEventListener('submit', e => e.preventDefault());
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(long(false));
      $('copy').textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren($('out'));
      $('copy').textContent = 'Press Ctrl+C now';
    }
    setTimeout(() => ($('copy').textContent = 'Copy it'), 2500);
  };
  draw();
})();

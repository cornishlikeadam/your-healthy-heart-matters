const $ = (s, root=document) => root.querySelector(s);
const tabs = [...document.querySelectorAll('.demo nav a')];
function switchPanel() {
  const current = tabs.find(a => a.hash === location.hash) || tabs[0];
  for (const link of tabs) {
    link.setAttribute('aria-current', String(link === current));
    $(`[data-panel="${link.hash.slice(1)}"]`).hidden = link !== current;
  }
}
addEventListener('hashchange', switchPanel);
switchPanel();
$('#resetDemo').onclick = () => location.reload();

const feed = $('#feed'), posts = [...feed.children];
const pressed = btn => btn.getAttribute('aria-pressed') === 'true';
const hearts = post => Number($('[data-like]',post).textContent.slice(2));
function sort() {
  const mode = $('#order').value;
  const list = [...posts];
  if (mode === 'Most hearts') list.sort((a,b) => hearts(b)-hearts(a));
  for (const post of list) {
    post.hidden = (mode === 'Saved' && !pressed($('[data-bookmark]',post))) ||
      (mode === 'Unanswered' && !!$('[role=log]',post).children.length);
    feed.append(post);
  }
  $('#none').hidden = list.some(post => !post.hidden);
}
$('#order').onchange = sort;
function message(log, name, body) {
  const item = document.createElement('div'), by = document.createElement('b'), p = document.createElement('p');
  by.textContent = name;
  p.textContent = body;
  item.append(by,p);
  log.append(item);
  if (log.matches('.messages')) log.scrollTop = log.scrollHeight;
}
const chat = $('[data-panel=chat]');
$('#suggest').onclick = () => {
  const box = $('textarea',chat);
  box.value = 'Can I bring a friend?';
  box.focus();
};
let turn = 0;
function respond(text) {
  const answers = [['Mae','I’ll save a seat at our table.'],['June','I’m bringing extra copies of the recipes.'],['Leon','See you at the swap!']];
  const [name, answer] = /friend/i.test(text) ? ['Mae','Yes! Bring a friend. We have extra chairs.'] : answers[turn++ % answers.length];
  const send = $('[data-send]',chat);
  send.disabled = true;
  $('#typing').textContent = name + ' is typing…';
  setTimeout(() => {
    message($('.messages'),name,answer);
    $('#typing').textContent = '';
    send.disabled = false;
  }, 950);
}
$('.demo').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const post = b.closest('.sample');
  if (b.hasAttribute('aria-pressed')) {
    const on = !pressed(b);
    b.setAttribute('aria-pressed', String(on));
    if (b.dataset.like) b.textContent = (on ? '♥ ' : '♡ ') + (+b.dataset.like + Number(on));
    if (b.hasAttribute('data-bookmark')) {
      b.textContent = on ? 'Saved' : 'Save';
      if ($('#order').value === 'Saved') sort();
    }
    if (b.dataset.rsvp) {
      b.textContent = on ? 'Undo RSVP' : 'Try RSVP';
      b.nextElementSibling.textContent = (+b.dataset.rsvp + Number(on)) + ' going' + (on ? ' including you' : '');
    }
  }
  if (b.matches('[data-expand],[data-reply]')) {
    const branch = $('.branch',post);
    branch.hidden = b.matches('[data-expand]') && !branch.hidden;
    $('[data-expand]',post).setAttribute('aria-expanded',String(!branch.hidden));
    if (b.matches('[data-reply]')) $('textarea',post).focus();
  }
  if (b.matches('[data-send]')) {
    const box = $('textarea',b.parentElement), text = box.value.trim();
    box.focus();
    if (!text) return;
    const log = $('[role=log]',post || chat);
    message(log,'You',text);
    box.value = '';
    if (post) {
      const n = log.children.length;
      $('[data-expand]',post).textContent = n + (n === 1 ? ' reply' : ' replies');
    } else respond(text);
  }
});

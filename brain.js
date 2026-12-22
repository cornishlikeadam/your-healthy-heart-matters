// The Ask tab. Safety rules run first, every time. Then a paid model if one is switched on (ai.js), or this file's own search.
// It never acts by itself. It hands back cards, and a card does something only when the visitor taps it.
import { LIB, BIZDOCS } from './kb.js';
import { FAQ } from './content.js';
const STOP = new Set('a an and are as at be been but by can could did do does for from get got had has have how i if in is it its just like me my of on or our she should so some than that the their them then there they this to up us was we were what when where which who why will with would you your about tell explain mean know need want please am her him his'.split(' '));
const norm = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/(\d)\.(\d)/g, '$1_$2').replace(/[^a-z0-9_/ -]/g, ' ').replaceAll('_', '.').replace(/\s+/g, ' ').trim();
const stem = w => w.length > 4 ? w.replace(/(ing|ed|es|s|e)$/, '') : w;
const words = s => norm(s).split(/[ -]/).filter(w => w && !STOP.has(w)).map(stem);
const strip = s => s.replace(/<[^>]+>/g, '');
const faq = FAQ.map(([q, a], i) => ({ id: 'f-' + i, n: q, also: '', t: [strip(a)], page: ['More questions', '/coaching'] }));
export const DOCS = [...LIB, ...BIZDOCS, ...faq].map(d => ({ ...d, phrases: d.also.split(',').map(norm).filter(Boolean), head: new Set(words(d.n + ' ' + d.also)), body: words(d.t.join(' ')) }));
export const doc = id => DOCS.find(d => d.id === id);
const df = new Map(); for (const d of DOCS) for (const w of new Set([...d.head, ...d.body])) df.set(w, (df.get(w) || 0) + 1);
const rare = w => Math.log(1 + DOCS.length / (df.get(w) || .5));
export function search(q) {
  const n = ` ${norm(q)} `, ws = [...new Set(words(q))]; if (!ws.length) return [];
  return DOCS.map(d => { let s = 0; for (const p of [...d.phrases, norm(d.n)]) if (n.includes(` ${p} `)) s += 4 + p.split(' ').length * 3; for (const w of ws) { if (d.head.has(w)) s += rare(w) * 1.6; const c = d.body.filter(x => x === w).length; if (c) s += rare(w) * Math.min(.9, .4 + c * .15); } return { d, s: d.id[0] === 'f' ? s * .8 : s }; }).filter(r => r.s > 3.2).sort((a, b) => b.s - a.s);
}
const from = d => d.src ? [{ name: d.src[0], url: d.src[1] }] : [];
const go = (label, to) => ({ do: 'go', label, to });
const ALARM = [
  [/\b(kill myself|suicid\w*|end my life|want to die|hurt myself)\b/, 'You matter, and you don’t have to carry this alone. Call or text 988 now, any hour, and talk to someone. If you’re in danger this minute, call 911.', { do: 'tel', label: 'Call 988', to: 'tel:988' }],
  [/\b(chok(ing|es)|cant (speak or )?cough)\b/, 'If someone is choking and can’t speak, cough or breathe, have someone call 911 and start five back blows, then five thrusts.', go('Show me the steps', '/emergency#zone-choking')],
  [/\b(collapsed|unconscious|not breathing|isnt breathing|stopped breathing|unresponsive|wont wake|passed out|no pulse)\b/, 'Call 911 now and put the phone on speaker. If they aren’t breathing, push hard and fast in the center of the chest.', go('Keep the beat with me', '/emergency#zone-collapse')],
  [/^(?!.*\bchest\b).*(?:\b(face|mouth|eye) (is |looks |just )?(droop\w*|dropp\w*|numb|crooked)|\bdrooping\b|slurr\w*|cant (move|lift|feel) (my|his|her|their|one)|(arm|leg|side) (is |went |just |feels )?(weak|numb)|having a stroke|sudden (numb|weak|confus|vision)\w*|worst headache)/, 'Those can be signs of a stroke. Call 911 now, even if they go away. Write down when it started.', go('Show me the steps', '/emergency#zone-stroke'), 'stroke'],
  [/chest (is |feels |really |been |still )*(pain\w*|hurt\w*|tight\w*|pressure|heavy|squeez\w*|ach\w*)|(pain|pressure|tightness|heaviness|squeezing) (in|on) (my|his|her|the) chest|cant (breathe|catch my breath)|(trouble|hard|struggling|difficulty) (to )?breath\w*|short(ness)? of breath|having a heart attack/, 'If this is happening now, call 911. Don’t drive yourself, and don’t wait to see if it passes.', go('Show me the steps', '/emergency#zone-chest'), 'attack'],
];
const LEARN = /^(what|whats|why|how|when|which|does|do|is|are|can|could|tell|explain|signs|symptoms|difference)\b/, NOWISH = /\b(right now|now|today|tonight|im having|i am having|i have|i feel|im feeling|my chest|my face|my arm|hes|shes|he is|she is|my (husband|wife|mother|mom|father|dad|son|daughter|friend|brother|sister)|started|keeps?)\b/;
const BPCAT = (s, d) => s >= 140 || d >= 90 ? 'That’s in the stage 2 range. Share it with your doctor soon.' : s >= 130 || d >= 80 ? 'That’s in the stage 1 range. Keep logging and bring it to your doctor.' : s >= 120 ? 'That’s a little above normal. The next few readings will tell you more.' : s < 90 || d < 60 ? 'That’s on the low side. If you feel dizzy or faint, call your doctor.' : 'That’s in the normal range.';

/* These answers never come from a model. */
export function rules(q) {
  const n = norm(q);
  for (const [re, say, card, topic] of ALARM) if (re.test(n)) {
    const asking = LEARN.test(n) && !NOWISH.test(n) && card.to !== 'tel:988', hit = asking && (search(q).find(r => LIB.some(l => l.id === r.d.id) && r.d.phrases.some(p => n.includes(p))) || (topic && { d: doc(topic) }));
    if (!asking) return { alarm: true, title: card.to === 'tel:988' ? 'Please talk to someone' : 'Call 911 first', say: [say], cards: [...(card.to === 'tel:988' ? [] : [{ do: 'tel', label: 'Call 911', to: 'tel:911' }]), card], from: [] };
    if (hit) return { title: hit.d.n, say: [say, ...hit.d.t], cards: [{ ...card, label: 'Open the Emergency Zone' }, go('Read it in the library', '/library#' + hit.d.id)], from: from(hit.d) };
    return { title: 'If it’s happening now', say: [say], cards: [{ do: 'tel', label: 'Call 911', to: 'tel:911' }, card], from: [] };
  }
  const bp = /\b(\d{2,3})\s*(?:\/|over)\s*(\d{2,3})\b/.exec(n);
  if (bp) {
    const s = +bp[1], d = +bp[2]; if (s >= 60 && s <= 260 && d >= 30 && d <= 160 && s > d && !LEARN.test(n)) {
      if (s > 180 || d > 120) return { alarm: true, title: `${s} over ${d} is very high`, say: ['Sit still for at least a minute and take it again.', 'If it’s still that high and you have chest pain, trouble breathing, back pain, numbness, weakness, or trouble seeing or speaking, call 911. If you feel fine, call your doctor now.'], cards: [{ do: 'tel', label: 'Call 911', to: 'tel:911' }, go('Time my minute', '/emergency#zone-pressure'), { do: 'bp', label: `Save ${s}/${d} to my log`, s, d }], from: [] };
      return { title: `${s} over ${d}`, say: [BPCAT(s, d), 'One reading can’t diagnose you. Want me to write it down?'], cards: [{ do: 'bp', label: `Save ${s}/${d} to my log`, s, d }, go('What the numbers mean', '/library#numbers')], from: from(doc('numbers')) };
    }
  }
  if (/\b(stop|quit|skip|double|halve|change|switch|come off|wean|increase|lower|cut|start)\w*( \w+){0,4} (medicine|medication|meds?|pills?|dose|dosage|statins?|thinners?|lisinopril|losartan|amlodipine|metoprolol|warfarin|eliquis|aspirin|water pill)\b|how much \w+ should i take|\b(should|can) i (take|mix)\b/.test(n)) return { title: 'That one’s for your doctor', say: ['I can’t tell you to start, stop or change a medicine, and neither can a coach. Call the doctor or pharmacist who knows your list. Don’t stop one on your own while you wait.', 'I can save the question, so it’s ready when you talk to them.'], cards: [{ do: 'question', label: 'Save it for my doctor', text: q.trim() }, go('What each kind of pill does', '/library#bpmeds')], from: [] };
  return null;
}
/* Things people ask to have done. */
const DO = [
  [/\b(my|an?|next|doctors?) (appointment|visit|checkup)\b.*|\b(ready|prepare|prep)\b.*\b(doctor|appointment|visit)\b/, n => /\b(ready|prepare|prep|help|sheet|make|build|have|got)\b/.test(n), () => ({ title: 'Let’s get you ready', say: ['I’ll take your last readings, your saved questions and your medicines, and put them on one page you can print and hand over.'], cards: [{ do: 'visit', label: 'Build my visit sheet', member: true }, { do: 'question', label: 'Save a question first', text: '' }] })],
  [/\b(plan|goal|goals|where do i start|get started|get from|a to b|step by step|bring (it|my pressure|my blood pressure|my cholesterol|my weight) down|get my (pressure|blood pressure|cholesterol|weight) down|lower my (blood )?pressure)\b/, n => !/\bplans? (cost|price)/.test(n), () => ({ title: 'From here to there', say: ['Tell me where you are and where you want to be. I’ll lay out four small stops between them, and you check them off as you go.', 'It works beside your doctor’s plan. It doesn’t replace it.'], cards: [{ do: 'plan', label: 'Draw my line from A to B', member: true }, { do: 'call', label: 'Talk it through with Veola' }] })],
  [/\b(remind|reminder|alarm|calendar)\b/, n => !/remind me to ask/.test(n), () => ({ title: 'I can put it on your calendar', say: ['Pick what and when. You’ll get a file that opens in your phone’s or computer’s own calendar, and it repeats every day.'], cards: [{ do: 'remind', label: 'Make the reminder', member: true }] })],
  [/\b(send|share|give|show)\b.*\b(readings?|numbers|log|pressures?|weights?)\b.*\b(veola|her|coach)\b|\b(send|share)\b.*\b(veola|her|coach)\b.*\b(readings?|numbers|log)\b/, () => true, () => ({ title: 'Send your readings to Veola', say: ['I’ll show you exactly what goes before anything is sent. She sees it on her desk with your name.'], cards: [{ do: 'send', label: 'Show me what goes', member: true }] })],
  [/\b(ask my doctor|question for my doctor|remind me to ask|save (this|a) question|write (this|that|it) down)\b/, () => true, (n, q) => ({ title: 'I’ll hold that for you', say: ['It goes in your Heart Book, on this device, under questions for your doctor.'], cards: [{ do: 'question', label: 'Save the question', text: q.replace(/^.*?(remind me to ask (my doctor )?|ask my doctor|question for my doctor:?|write (this|that|it) down:?)\s*/i, '').trim() }] })],
  [/\b(call me|call you|book|schedule|appointment|free call|talk to (veola|viola|her|someone|a person|somebody)|speak (to|with)|have her call|sign me up|i need help)\b/, () => true, () => ({ title: 'Let’s get you a call', say: ['It’s 20 minutes and free. Tell me how to reach you, and I’ll put it on Veola’s desk.'], cards: [{ do: 'call', label: 'Ask for my call' }] })],
  [/\b(weigh|weight is|i weighed)\b.*\d|\d+(\.\d)? ?(lbs?|pounds)\b/, () => true, n => { const lb = +(/(\d{2,3}(?:\.\d)?)/.exec(n) || [])[1]; return lb >= 60 ? { title: `${lb} pounds this morning`, say: ['I’ll save it and check it against yesterday and last week. A fast gain matters most if you have heart failure.'], cards: [{ do: 'weight', label: `Save ${lb} pounds`, lb }], from: from(doc('failure')) } : null; }],
  [/\b(join|enter|open) (the |my )?(meeting|session|zoom|room)\b|\bmeeting code\b/, () => true, () => ({ title: 'Going in?', say: ['Type the six-letter code Veola sent you.'], cards: [{ do: 'meet', label: 'Take me in' }] })],
  [/\b(learn|teach me|show me|practice) .*\bcpr\b|\bcpr\b/, () => true, () => ({ title: 'CPR', say: ['Push hard and fast in the center of the chest, 100 to 120 times a minute. The Emergency Zone keeps the beat for you and has the videos.'], cards: [go('Practice the beat', '/emergency#zone-collapse')], from: [{ name: 'American Heart Association', url: 'https://cpr.heart.org/en/cpr-courses-and-kits/hands-only-cpr' }] })],
];
export function local(q) {
  const n = norm(q);
  if (/^(hi|hello|hey|good (morning|afternoon|evening)|thanks?|thank you)\b/.test(n) && n.split(' ').length < 5) return { title: /thank/.test(n) ? 'Anytime' : 'Hello there', say: ['Ask me about your heart, about coaching, or about Veola. I can also do a few things for you, like save a reading or ask for a call.'], cards: [], from: [] };
  const asksCost = /\b(cost|price|how much|fees?|charge|insurance|refund)\b/.test(n);
  if (!asksCost) for (const [re, when, make] of DO) if (re.test(n) && when(n)) { const r = make(n, q); if (r) return { from: [], ...r }; }
  const hits = search(q), top = hits[0];
  if (!top) return { title: 'I don’t have that one', say: ['It isn’t in this library, and I won’t guess about your heart. Veola or your doctor can answer it.'], cards: [{ do: 'question', label: 'Save it for my doctor', text: q.trim() }, { do: 'call', label: 'Ask Veola to call me' }], from: [], missed: true };
  const d = top.d, lib = LIB.some(l => l.id === d.id), cards = [];
  if (d.page) cards.push(go(...d.page)); if (lib) cards.push({ do: 'question', label: 'Save a question for my doctor', text: d.ask }); if (d.card) cards.push({ do: d.card, label: 'Ask for my free call' });
  return { title: d.n, say: d.t, cards, from: from(d), topic: lib ? d.id : undefined, more: (lib ? d.near.map(doc) : hits.slice(1, 4).map(h => h.d)).filter(x => x && x.id !== d.id).slice(0, 4).map(x => x.n) };
}

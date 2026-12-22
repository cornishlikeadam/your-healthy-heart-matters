// The paid helper. OFF unless AI_LIVE=1. While it's off, nothing here runs and nothing is sent or billed.
// brain.js checks for emergencies and medicine changes first, so those never reach a model.
// The model can't act. Its tools only put a card on the visitor's screen, and the visitor decides.
import { LIB, BIZDOCS } from './kb.js';
import { doc } from './brain.js';
export const ON = process.env.AI_LIVE === '1', DAILY = +process.env.AI_DAILY_MAX || 150;
const MODEL = process.env.AI_MODEL || 'claude-opus-5-5';
const S = { type: 'string' }, tool = (name, description, properties = {}) => ({ name, description, strict: true, input_schema: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false } });
const PAGES = { emergency: ['The Emergency Zone', '/emergency'], artery: ['Look inside an artery', '/your-heart'], numbers: ['My numbers', '/numbers'], coaching: ['Coaching', '/coaching'], talk: ['Heart to heart', '/heart-to-heart'], meet: ['Meet', '/meet'], veola: ['Your coach', '/veola'], members: ['Members', '/members'] };
export const TOOLS = [
  tool('show_topic', 'Show the library entry an answer came from. Call it once whenever you answer a heart question.', { id: { ...S, enum: LIB.map(l => l.id) } }),
  tool('open_page', 'Offer a button to a page on this site.', { page: { ...S, enum: Object.keys(PAGES) } }),
  tool('offer_call', 'Offer the free 20-minute call with Veola. The visitor types their own details on the card.'),
  tool('offer_log_pressure', 'Offer to save a blood pressure reading the visitor gave you.', { top: { type: 'integer' }, bottom: { type: 'integer' } }),
  tool('offer_log_weight', 'Offer to save a morning weight in pounds the visitor gave you.', { pounds: { type: 'number' } }),
  tool('offer_doctor_question', 'Offer to save a question for the visitor’s doctor. Write it in their voice.', { question: S }),
  tool('offer_plan', 'Members. Offer to draw a four-stop plan from where they are to where they want to be.'),
  tool('offer_visit_sheet', 'Members. Offer to build a one-page sheet for the next doctor visit.'),
  tool('offer_send_readings', 'Members. Offer to send the readings saved on their device to Veola.'),
  tool('offer_reminder', 'Members. Offer a daily calendar reminder.'),
];
const CARD = { offer_call: () => ({ do: 'call', label: 'Ask for my free call' }), offer_log_pressure: i => i.top > i.bottom && i.top <= 260 && i.bottom >= 30 ? { do: 'bp', label: `Save ${i.top}/${i.bottom} to my log`, s: i.top, d: i.bottom } : null, offer_log_weight: i => i.pounds >= 60 && i.pounds <= 700 ? { do: 'weight', label: `Save ${i.pounds} pounds`, lb: i.pounds } : null, offer_doctor_question: i => ({ do: 'question', label: 'Save it for my doctor', text: String(i.question).slice(0, 300) }), offer_plan: () => ({ do: 'plan', label: 'Draw my line from A to B', member: true }), offer_visit_sheet: () => ({ do: 'visit', label: 'Build my visit sheet', member: true }), offer_send_readings: () => ({ do: 'send', label: 'Show me what goes', member: true }), offer_reminder: () => ({ do: 'remind', label: 'Make the reminder', member: true }), open_page: i => PAGES[i.page] ? { do: 'go', label: PAGES[i.page][0], to: PAGES[i.page][1] } : null };
export const SYSTEM = `You are the helper on Your Healthy Heart Matters, the website of Veola Davis, RN, a heart health coach in Florissant, Missouri. Visitors are mostly adults over 40, and many are worried.

Answer only from the reference below. If it isn't there, say you don't have it, and offer the call or a saved doctor question. Never guess a price, a policy, a credential or a medical fact.

You teach. You don't diagnose, read test results as a verdict, or advise starting, stopping or changing a medicine. Send those to the visitor's doctor or pharmacist. If anything sounds like an emergency happening now, say to call 911 before anything else.

Write two to four short plain sentences, warm and direct, with no lists, headings or markdown. When something can be done for the visitor, use a tool to offer it. A tool only shows a card, and nothing happens until they tap it, so never say something is saved, sent or booked.

REFERENCE
${[...LIB, ...BIZDOCS].map(d => `[${d.id}] ${d.n}: ${d.t.join(' ')}`).join('\n')}`;

let client;
export async function ask(q, history = []) {
  client ??= new (await import('@anthropic-ai/sdk')).default({ timeout: 40_000, maxRetries: 1 });
  const messages = [...history.slice(-6).map(m => ({ role: m.role, content: m.text })), { role: 'user', content: q }], cards = [], text = []; let topic;
  for (let step = 0; step < 4; step++) {
    const r = await client.beta.messages.create({ model: MODEL, max_tokens: 4000, output_config: { effort: 'low' }, system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }], tools: TOOLS, messages, ...(/^claude-(opus-5-5|sonnet-5-5|fable-5)/.test(MODEL) ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}) });
    if (r.stop_reason === 'refusal') return null;
    text.push(...r.content.filter(b => b.type === 'text').map(b => b.text)); const calls = r.content.filter(b => b.type === 'tool_use'); if (r.stop_reason !== 'tool_use') break;
    messages.push({ role: 'assistant', content: r.content }, { role: 'user', content: calls.map(b => {
      let ok = true; if (b.name === 'show_topic') { ok = !!doc(b.input.id); if (ok) topic = b.input.id; } else { const c = CARD[b.name]?.(b.input); ok = !!c; if (c && cards.length < 3 && !cards.some(x => x.label === c.label)) cards.push(c); }
      return { type: 'tool_result', tool_use_id: b.id, is_error: !ok, content: ok ? 'The card is on their screen. Nothing happens until they tap it.' : 'That didn’t fit. Leave it out.' };
    }) });
  }
  const say = text.join('\n\n').split(/\n+/).map(s => s.trim()).filter(Boolean).slice(0, 6); if (!say.length) return null;
  const d = topic && doc(topic); return { title: d ? d.n : 'Here’s what I know', say, cards, topic, from: d?.src ? [{ name: d.src[0], url: d.src[1] }] : [], ai: true };
}

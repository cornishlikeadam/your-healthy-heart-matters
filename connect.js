// What each video is connected to: a library topic, a conversation, and the parts worth jumping to.
// [library topic (kb.js), conversation topic (together.js), [[second, what happens there], ...]]
// The times come from each video's own chapters and captions, read December 2026. If a video is replaced, check them again.
import { LIB } from './kb.js';
import { TOPICS } from './together.js';
const S = 'After a stroke', F = 'Food', P = 'Blood pressure', C = 'Caring for someone', A = 'After a scare', J = 'Just talking', M = 'Medicine';
const TIES = {
  'aBsEHBmAIVo': ['stroke', S, [[29, 'Kitchen tips'], [109, 'Make the tuna salad']]],
  'G4-f2Jqp5jo': ['stroke', S, [[29, 'Front-loading machines'], [85, 'Doing the wash']]],
  'XS357HiGea4': ['stroke', S, [[47, 'Ask for a home safety check'], [75, 'Rugs, cords and clutter'], [105, 'The bathroom'], [150, 'Shoes and walking']]],
  'iCTpnGckX_I': ['stroke', S, [[47, 'A safer bath or shower'], [127, 'Getting dressed'], [186, 'Socks and shoes'], [208, 'Hair'], [238, 'Teeth']]],
  '2YVKkBU6gUI': ['stroke', S, [[32, 'Make a list'], [68, 'A sample week'], [105, 'Saving your energy']]],
  'ik6uCpbkKDo': ['stroke', S, [[9, 'What aphasia is'], [48, 'What it can feel like'], [143, 'How family can help']]],
  'fq2RjVyJ2T8': ['stroke', S, [[167, 'The first 90 days'], [229, 'Moving and eating'], [298, 'Driving again'], [331, 'Looking after your mind']]],
  '50XovM9ouQI': ['stress', C, [[45, 'Signs of burnout'], [75, 'Taking care of you'], [105, 'Making the work easier']]],
  'x9zFzOXatYA': ['stress', C, []],
  'gdlVJOkmJd4': ['dash', F, [[127, 'Chicken picadillo'], [333, 'The rice dish'], [524, 'Dessert']]],
  '0Hku9svJUcY': ['dash', F, [[0, 'The sauce'], [30, 'Chicken and pineapple'], [45, 'On the grill']]],
  'BmPuIaXEMkY': ['dash', F, [[15, 'Mix the meatballs'], [60, 'Bake and serve']]],
  'CIOTMZdq9To': ['dash', F, [[15, 'Frozen is fine'], [30, 'Protein on a budget'], [60, 'Quick grains']]],
  'Onyc0tTogsw': ['dash', F, [[15, 'Rinse the can'], [34, 'Your own dressing'], [60, 'Baking swaps']]],
  'zJY3KEF-_MU': ['salt', F, [[30, 'How much is too much'], [183, 'Reading the label'], [261, 'Flavor without salt'], [403, 'Eating out']]],
  '5tx_8LHgxVw': ['attack', A, [[11, 'Call first'], [30, 'Push hard and fast']]],
  'M7I3mJTy4RI': ['attack', A, [[20, 'Using the AED'], [130, 'Back to CPR']]],
  '6Ko76ANM-z8': ['attack', A, [[28, 'Turning on the AED'], [85, 'Back to CPR']]],
  'in8j2Q2z3HE': ['attack', A, [[32, 'Putting on the pads'], [67, 'Where the pads go'], [126, 'Giving a shock']]],
  'psx-QcxL1A8': ['attack', A, [[37, 'Heart attack'], [133, 'Cardiac arrest']]],
  'Es-Cr9uRXgQ': ['attack', A, [[30, 'The signs'], [77, 'What to do']]],
  '_IKsovN8Pic': ['women', A, [[60, 'The warning signs'], [124, 'Calling 911']]],
  'BkC9jg3ji6I': ['women', A, [[48, 'What she felt'], [155, 'At the hospital'], [256, 'Her advice']]],
  'v4DdWuoVCgg': ['angina', A, []],
  'XQJGjSko5V4': ['attack', A, [[75, 'Why not to wait'], [181, 'Other reasons to call'], [237, 'When not to']]],
  'C8EO3SM0Y_w': ['stroke', S, []],
  'A4ya8CBM51k': ['stroke', S, [[22, 'Balance'], [30, 'Eyes'], [56, 'Arms'], [68, 'Speech']]],
  '8R3RWC-xx1I': ['attack', A, [[17, 'Back blows'], [61, 'Thrusts'], [154, 'If thrusts won’t work']]],
  '9pTnepZd5as': ['attack', A, [[23, 'Look in the mouth'], [48, 'Breaths and CPR']]],
  'rXTQAHwOdtU': ['numbers', P, [[39, 'When to take it'], [107, 'How to sit'], [220, 'Picking a cuff']]],
  'jyzjgIXTKzE': ['bpmeds', M, [[37, 'What gets in the way'], [57, 'What can help']]],
  'XbLmIoyDJuE': ['bpmeds', M, [[45, 'Habits first'], [71, 'Side effects'], [133, 'Ask your pharmacist']]],
  '52eMwhf8UfI': ['failure', J, [[25, 'Swelling and fast weight gain'], [39, 'Trouble breathing'], [77, 'Living with it']]],
  'KLRk8QAQ524': ['failure', J, []],
  'jP9of5XJdBs': ['rehab', A, [[0, 'Her first day'], [45, 'After 12 weeks'], [60, 'What she tells people']]],
  'UaolDzxn-vE': ['cholesterol', J, [[33, 'LDL'], [61, 'HDL'], [84, 'Triglycerides']]],
  'sa2RUE21tHc': ['cholesterol', J, [[86, 'LDL and HDL'], [165, 'Getting tested'], [208, 'Bringing it down']]],
  'HNpKUaKqu3A': ['afib', J, [[21, 'What people feel'], [79, 'Why it can cause a stroke']]],
  'VPxGDESq_fk': ['diabetes', J, [[270, 'Speak up at the doctor'], [300, 'Five numbers to know'], [330, 'Getting moving']]],
  'SMsTLXiyQWc': ['move', J, [[35, 'The eight']]],
  'q88PrTp2kH0': ['move', J, [[213, 'Warm up'], [422, 'Legs'], [827, 'Hands and wrists'], [1288, 'Cool down']]],
  'BszhjnHOX_E': ['apnea', J, [[42, 'Four things to try']]],
  'utAEZj_LzEA': ['stress', J, [[30, 'Breathe with the doctor']]],
  'qk3Gvs6isfM': ['smoke', J, [[0, 'Set a date'], [30, 'Medicine that can help'], [45, 'Quit lines']]],
  'n6uIOj5SMtQ': ['women', C, []],
};
const NEW = { 'Blood pressure': ['pressure', P], 'Stroke': ['stroke', S], 'After a stroke': ['stroke', S], 'Food': ['dash', F], 'Cholesterol': ['cholesterol', J], 'Heart failure': ['failure', J], 'Caring for someone': ['stress', C], 'Rest and stress': ['stress', J] }; // for a video Veola adds herself
const topic = id => LIB.find(l => l.id === id);
// One small map the page carries: everything the closer look needs.
export const ties = videos => Object.fromEntries(videos.map(v => {
  const [lib, talk, moments] = TIES[v.id] || [...(NEW[v.topic] || ['attack', A]), []], l = topic(lib);
  const close = o => { const t = (TIES[o.id] || NEW[o.topic] || [])[0]; return (t === lib ? 4 : l.near.includes(t) ? 2 : 0) + (o.topic === v.topic ? 3 : 0); };
  const next = videos.filter(o => o.id !== v.id).map(o => [close(o), o.id]).filter(x => x[0] > 1).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
  return [v.id, { lib, name: l.n, ask: l.ask, line: l.t[0].split(/(?<=[.?!])\s/)[0], talk: TOPICS.includes(talk) ? talk : J, moments, next }];
}));
export const tied = id => TIES[id];

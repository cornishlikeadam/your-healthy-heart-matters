// Facts for Your Healthy Heart Matters. Each one names its source; docs/RESEARCH.md has the full list.
export const PHONE = '314-774-2636';
const A = 'https://www.heart.org/en/health-topics/', C = 'https://www.cdc.gov/';
export const BPSRC = A + 'high-blood-pressure/understanding-blood-pressure-readings', HD = C + 'heart-disease/data-research/facts-stats/index.html', BP = C + 'high-blood-pressure/data-research/facts-stats/index.html';
const OLD = ['Her first heart site'], // no link: that page gives old prices. The address is in docs/RESEARCH.md
  BIO = ['Her published bio', 'https://web.archive.org/web/20260922152523/https://www.veoladavis.com/meet-veola.html'];

export const FOUR = [
  { id: 'pressure', h: 'High blood pressure', lead: 'The force on your artery walls stays too high.', p: ['It usually has no warning signs, so a cuff is the only way to know. Over time the extra force wears on the heart, brain and kidneys.', 'Nearly half of U.S. adults have it (48%). Among Black adults it’s 59.6%. Only 22.5% of people who have it have it under control.'], coach: 'Taking a reading right, reading your log, and working out what gets in the way of your medicine, your meals or your sleep.', src: ['CDC', BP] },
  { id: 'cholesterol', h: 'High cholesterol', lead: 'Too much LDL builds up inside the artery wall.', p: ['The buildup is called plaque. You can’t feel it, and a simple blood test is the only way to find it. Most healthy adults need that test every 4 to 6 years, and sooner if it runs in the family.', 'Some families pass down very high LDL. It’s called familial hypercholesterolemia, and an LDL above 190 is one sign. If a parent had it, tell your doctor.'], coach: 'What your lab numbers mean, which questions to bring back to your doctor, and food changes your family will really eat.', src: ['CDC', C + 'cholesterol/about/myths.html'] },
  { id: 'disease', h: 'Heart disease', lead: 'Plaque narrows the arteries that feed the heart.', p: ['It was behind 1 in 5 U.S. deaths in 2024. It’s also the number one killer of women, and only about 56% of women know that.', 'A heart attack can feel like pressure in the chest. In women it can also be an upset stomach, a sore back or jaw, or being unusually tired.'], coach: 'Knowing your own warning signs, keeping up with treatment, and building back up after a scare.', src: ['CDC', C + 'heart-disease/about/women-and-heart-disease.html'] },
  { id: 'failure', h: 'Heart failure', lead: 'The heart is still beating, but it can’t pump as well as the body needs.', p: ['Nearly 6.7 million American adults live with it. Fluid backs up, so the first clues are often swollen feet, tight shoes, or needing another pillow to breathe at night.', 'Weigh yourself every morning. Three pounds or more in a day, or five in a week, is a reason to call your doctor, unless your care team gave you a different number.'], coach: 'The daily weigh-in, salt you didn’t know you were eating, and catching a flare early enough to stay home.', src: [ 'American Heart Association', 'https://www.heart.org/-/media/Files/Health-Topics/Heart-Failure/Heart-Failure-Partnering-in-Your-Treatment.pdf'] },
];
export const HOME = [ // close to home: [number, what, source name, link]
  ['157,199', 'people in Missouri died of heart disease from 2009 to 2019. It’s the state’s leading cause of death.', 'Missouri Department of Health', 'https://health.mo.gov/sites/health/files/media/pdf/2026/01/Missouri%20Office%20of%20Rural%20Health%27s%20Biennial%20Report%202020-2021.pdf'],
  ['2,403', 'deaths a year in St. Louis County, on average, from 2019 to 2023.', 'St. Louis American', 'https://www.stlamerican.com/your-health-matters/heart-diseases-heavy-toll-in-st-louis/'],
  ['1 in 5', 'deaths in the whole country in 2024 were from heart disease.', 'CDC', HD],
];
export const STUDY = { url: 'https://pubmed.ncbi.nlm.nih.gov/36473304/', name: 'International Journal of Nursing Studies, 2023' };

export const RIGHT = ['Skip coffee, cigarettes and exercise for 30 minutes first.', 'Empty your bladder.', 'Sit still for five minutes. No talking.', 'Back supported, feet flat, legs uncrossed.', 'Cuff on bare skin, just above the bend of your elbow, arm resting at heart height.', 'Take two readings, one minute apart, and write down both.'];
export const BOOK = [
  { h: 'The Heart Book', cover: true, p: ['Fill it in here. Print it for your next appointment.'] },
  { h: 'Start here', p: ['This book does three jobs. It helps you know your numbers, know your warning signs, and walk into your doctor’s office with your questions already written down.', 'What you type stays on this device. Nobody else can see it, Veola included.'] },
  { h: 'Know your numbers', table: [['Normal', 'Under 120', 'and under 80'], ['Elevated', '120–129', 'and under 80'], ['High, stage 1', '130–139', 'or 80–89'], ['High, stage 2', '140 or more', 'or 90 or more'], ['Severe', 'Over 180', 'or over 120']], src: ['American Heart Association', BPSRC] },
  { h: 'My last three readings', log: true },
  { h: 'My medicines', ask: ['What I take, and when', 'What each one is for', 'What makes it hard to take them'] },
  { h: 'My family’s heart', ask: ['Who had heart trouble, and how old were they?', 'Has anyone in my family had very high cholesterol?'] },
  { h: 'Questions for my doctor', ask: ['What should my blood pressure be?', 'What is each of my medicines for?', 'When should I call you instead of waiting?'] },
  { h: 'One thing I will do this week', ask: ['This week I will', 'The person who will check on me is'] },
];

export const DOES = [
  ['Goals that are yours', 'You choose what matters first. She helps you cut it down to a step you can take this week.'],
  ['Finding the gaps', 'She looks for what nobody ever explained to you, then the two of you make a plan to close it.'],
  ['Medicine, in plain words', 'What each one is for, why the timing matters, and what to ask before you stop one.'],
  ['Being heard by your doctor', 'You practice what to say, bring the right numbers, and leave knowing what was decided.'],
  ['Living with it day to day', 'The tools to manage your condition yourself and keep to the plan your doctor set.'],
  ['Fewer trips to the ER', 'Catching a flare-up early is the aim, before it turns into a hospital stay.'],
];
export const WHO = ['You’re over 40 and living with high blood pressure, high cholesterol, heart disease or heart failure.', 'Heart trouble runs in your family, and you’re trying to make sense of it.', 'You feel fine, and you’d like to keep it that way.', 'You’ve had a scare, and you don’t want another one.'];
export const TEAM = [['Finds out what’s wrong', 'Yes', 'No'], ['Prescribes or changes medicine', 'Yes', 'No'], ['Explains your numbers', 'Yes, when time allows', 'Yes, for as long as it takes'], ['Helps you change a habit', 'Sometimes', 'That’s the job'], ['Time with you', 'Often brief', 'One hour'], ['Between visits', 'Call the office', 'Text her or leave a voicemail']];
export const ASKS = [['What’s your training?', 'Registered nurse. 47 years in nursing, and seven as a full-time cardiac health coach.'], ['Can I check that?', 'Yes. Nurse licenses are public. Look anyone up free at <a href="https://www.nursys.com/">Nursys</a>.'], ['What won’t you do?', 'Diagnose, prescribe, or tell you to stop a medicine. She sends you back to your doctor for that.'], ['Will you work with my doctor’s plan?', 'Always. The plan your doctor gave you is where coaching starts.'], ['What will it cost?', 'The first 20 minutes are free. She goes over fees before you agree to anything.']];
export const FAQ = [
  ['What does it cost to start?', 'Nothing. The first call is a free 20-minute conversation to see whether coaching fits you. Veola goes over fees and packages on that call.'],
  ['What would you actually do for me?', 'Heart advice is confusing. One person says one thing about food, exercise or medicine, and the next says the opposite. Veola helps you find the right information, decide what’s best for you, and get past whatever keeps stopping you.'],
  ['Is this medical care?', 'No. Veola is a Registered Nurse, but as your coach she teaches and supports. She does not diagnose, prescribe or replace your doctor, and coaching is not a nurse-patient relationship.'],
  ['How long is a session?', 'One hour. She keeps a little time free after it in case you need it.'],
  ['What happens after our call?', 'You can text her or leave a voicemail with follow-up questions about what you discussed.'],
  ['Do you have packages?', 'Yes, including closer support for someone who just had a serious heart event. Ask about it on your free call.'],
  ['Does insurance cover it?', 'No. It’s something you choose to put toward your own health.'],
];
export const RECORD = [
  ['8 years', 'Nursing', 'Licensed Practical Nurse', BIO], ['39 years', 'Nursing', 'Registered Nurse. With her LPN years, 47 years in the profession at the time of the bio', BIO],
  ['Licenses', 'Nursing', 'Her first heart site lists active RN licenses in Missouri and several other states', OLD],
  ['7 years', 'Coaching', 'Full-time cardiac health coach with a Fortune 50 company', OLD], ['2015', 'Coaching', 'Began specializing in cardiac health', BIO], ['2,450+', 'Coaching', 'People coached', BIO],
  ['Her own', 'Coaching', 'Worked her own blood pressure back to a safe range, and coaches from what that taught her', OLD],
  ['Outreach', 'Community', 'Health outreach with Walgreens, Costco and SSM DePaul Hospital, through the nonprofit she founded', BIO],
  ['On air', 'Community', 'Appeared in a health news segment that SSM Health St. Louis shared', ['SSM Health St. Louis, Facebook', 'https://www.facebook.com/SSMHealthStLouis/posts/thank-you-to-dr-stephanie-schnepp-breast-surgeon-at-ssm-health-st-marys-hospital/10158028745749749/']],
  ['2022', 'Business', 'Registered Your Healthy Heart Matters LLC in October', ['Missouri Secretary of State', 'https://bsd.sos.mo.gov/BusinessEntity/BESearch.aspx?SearchType=0']], ['2023', 'Business', 'Opened the first Your Healthy Heart Matters site', OLD],
];
// Her own words, exactly as she wrote them on her first heart site.
export const OWNSRC = OLD, OWN = ['What’s holding you back?', 'I don’t believe in a one-size-fits-all approach. Each person is an individual and deserves a caring, compassionate expert to listen to them and help them achieve their optimal health goals.', 'My own journey to finding a heart healthy lifestyle has given me insight into the many challenges one may encounter…'];

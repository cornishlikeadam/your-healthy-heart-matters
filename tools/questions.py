"""Questions for Veola, as a fill-in PDF made from the site's own words.
  python tools/questions.py build            writes docs/Questions-for-Veola.pdf
  python tools/questions.py read FILE.pdf    prints her answers
Needs: pip install reportlab pypdf fonttools brotli. Uses node to read the site's files."""
import json, os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'Questions-for-Veola.pdf')

# (id, question, what the site says now, [boxes], [(field label, lines)])
ASK = [
    ('money', 'What do you charge?', 'Your first site said $250 to $500 an hour, and $4,000 for six months. This site shows no prices until you say.', ['Show prices on the site', 'Tell people on the call'], [('One hour', 1), ('Packages, and what comes with them', 3)]),
    ('refund', 'Do you give a refund if someone isn’t satisfied?', 'Your first site promised a full refund. This one doesn’t mention it.', ['Yes, all of it', 'Yes, with limits', 'No'], [('Any limits', 1)]),
    ('years', 'Are 47 years in nursing and 2,450 people coached still right?', 'Both numbers are on the front page or your page.', ['Both are right', 'Change them'], [('Years in nursing', 1), ('People coached', 1)]),
    ('license', 'Are your nursing licenses active?', 'The site repeats your first site: active in Missouri and several other states.', ['Yes', 'No', 'Some of them'], [('Which states', 1)]),
    ('certified', 'Are you board certified as a health coach?', 'Nothing on the site says you are.', ['Yes', 'No'], [('Who certified you, and what year', 1)]),
    ('domain', 'Can you sign in to GoDaddy for yourhealthyheartmatters.com?', 'We need it to put the site at that address. Please don’t write a password on this page.', ['Yes', 'No', 'Someone else can'], [('Who has the sign-in', 1)]),
    ('email', 'Does veola@yourhealthyheartmatters.com still work?', 'The site only gives your phone number, 314-774-2636.', ['Yes', 'No', 'Use a different one'], [('Email to use', 1)]),
    ('hours', 'When should people call you?', 'The site doesn’t list any hours.', [], [('Days and times', 1), ('How soon do you usually call back?', 1)]),
    ('name', 'What should the site call you?', 'Right now it says Veola.', ['Veola', 'Ms. Davis', 'Nurse Davis', 'Lady Vee'], [('Something else', 1)]),
    ('rose', 'What does the rose in your logo stand for?', 'It would make a good line on your page.', [], [('In your own words', 3)]),
    ('member', 'What should members get?', 'The first four are built and in testing. The rest are only ideas.', ['A plan from A to B', 'A doctor visit sheet', 'Sending you readings', 'Daily reminders', 'A monthly group call', 'Texting you'], [('Anything else', 2), ('What it should cost', 1)]),
    ('readings', 'When members send you readings, how often will you look?', 'The site tells them you aren’t watching around the clock.', ['Every day', 'Weekdays', 'Once a week', 'Before each session'], [('Anything they should know', 1)]),
    ('faq', 'What do people ask you all the time, and what do you tell them?', 'The helper on the site will learn these from you.', [], [('First question, and your answer', 3), ('Second question, and your answer', 3), ('Third question, and your answer', 3)]),
    ('clients', 'Has anyone you coached said we can use their words?', 'The site has no client quotes, because we don’t have any in writing. A first name is plenty here.', ['Yes', 'Not yet', 'I’ll ask'], [('First names, and what they said', 3)]),
    ('never', 'Is there anything the site should never say or promise?', '', [], [('Write it here', 2)]),
    ('else', 'What did we miss?', '', [], [('Anything at all', 4)]),
]

def site():
    js = "const [z,k,c]=await Promise.all(['zone','kb','content'].map(f=>import(`./${f}.js`)));console.log(JSON.stringify({s:z.SCENES,l:k.LIB,b:k.BIZDOCS,f:c.FOUR}))"
    node = next(n for n in (os.path.expanduser('~/.local/bin/node'), 'node') if n == 'node' or os.path.exists(n))
    return json.loads(subprocess.run([node, '--input-type=module', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)

def review(d):
    """(field id, title, paragraphs, source) for every page she should check."""
    yield 'Emergencies', 'Read these the way a nurse would. People may follow them in a bad moment.', [('e-' + s['id'], s['name'], [s['lead']] + [f'{i}. {t}' for i, t in enumerate(s['steps'], 1)] + ([s['note']] if s['note'] else []), s['src'][0]) for s in d['s']]
    yield 'Your heart, explained', 'The four longer pieces.', [('f-' + f['id'], f['h'], [f['lead']] + f['p'] + ['What coaching helps with: ' + f['coach']], f['src'][0]) for f in d['f']]
    yield 'Your business', 'This is what the helper tells people about you.', [(b['id'], b['n'], b['t'], '') for b in d['b']]
    yield 'The heart library', f"{len(d['l'])} short topics. Do a few at a time if you like.", [('l-' + l['id'], l['n'], l['t'] + ['Ask your doctor: “' + l['ask'] + '”'], l['src'][0]) for l in d['l']]

def build():
    from fontTools.ttLib import TTFont as FT
    from fontTools.varLib.instancer import instantiateVariableFont as fix
    from reportlab.lib.colors import HexColor
    from reportlab.lib.utils import simpleSplit
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.pdfgen import canvas
    tmp = tempfile.mkdtemp()
    for name, file, axes in (('Big', 'anybody', {'wght': 900, 'wdth': 84}), ('Text', 'anek', {'wght': 430, 'wdth': 100}), ('Bold', 'anek', {'wght': 700, 'wdth': 100})):
        f = FT(os.path.join(ROOT, 'public', 'fonts', file + '.woff2')); f.flavor = None; f = fix(f, axes); [f['name'].setName('Heart' + name, i, 3, 1, 0x409) or f['name'].setName('Heart' + name, i, 1, 0, 0) for i in (1, 4, 6)]; p = os.path.join(tmp, name + '.ttf'); f.save(p); pdfmetrics.registerFont(TTFont(name, p))
    INK, TEAL, PINK, APRICOT, AQUA, PALE, BERRY = map(HexColor, ('#06282d', '#005057', '#ff9ecb', '#ffb489', '#a9ecdf', '#e4f7f3', '#a23a70'))
    W, H = 612, 792; L, R, TOP, BOT = 54, 558, 734, 58; c = canvas.Canvas(OUT, pagesize=(W, H)); c.setTitle('Questions for Veola'); c.setAuthor('Your Healthy Heart Matters'); c.setSubject('Answers for the website')
    st = {'y': TOP, 'n': 1}
    def foot():
        if st['n'] > 1: c.setFont('Text', 10.5); c.setFillColor(TEAL); c.drawString(L, 32, 'Your Healthy Heart Matters. Questions for Veola'); c.drawRightString(R, 32, str(st['n']))
    def turn(): foot(); c.showPage(); st['n'] += 1; st['y'] = TOP
    def need(h):
        if st['y'] - h < BOT: turn()
    def lines(t, font, size, w): return simpleSplit(t, font, size, w)
    def text(t, font='Text', size=13, lead=None, x=L, w=None, color=INK):
        lead = lead or size * 1.32; c.setFont(font, size); c.setFillColor(color)
        for ln in lines(t, font, size, w or R - x): st['y'] -= lead; c.drawString(x, st['y'] + lead * .24, ln)
    def tall(t, font, size, w=R - L, lead=None): return len(lines(t, font, size, w)) * (lead or size * 1.32)
    def box(name, tip, label, x, y):
        c.acroForm.checkbox(name=name, tooltip=tip, x=x, y=y, size=16, buttonStyle='check', borderStyle='solid', borderWidth=1.5, borderColor=TEAL, fillColor=HexColor('#ffffff'), textColor=INK, forceBorder=True, fieldFlags='')
        c.setFont('Bold', 12.5); c.setFillColor(INK); c.drawString(x + 23, y + 3.5, label); return x + 23 + pdfmetrics.stringWidth(label, 'Bold', 12.5) + 24
    def entry(name, tip, n, x=L, w=R - L):
        h = 24 if n == 1 else n * 21; st['y'] -= h
        c.acroForm.textfield(name=name, tooltip=tip, x=x, y=st['y'], width=w, height=h, fontName='Helvetica', fontSize=12, borderWidth=0, fillColor=PALE, textColor=INK, borderColor=None, forceBorder=False, fieldFlags='multiline' if n > 1 else '', maxlen=2000)
        c.setStrokeColor(TEAL); c.setLineWidth(1.2); c.line(x, st['y'], x + w, st['y'])
    def rows(opts):
        out, x = [[]], L
        for o in opts:
            w = 23 + pdfmetrics.stringWidth(o, 'Bold', 12.5) + 24
            if x + w - 24 > R: out.append([]); x = L
            out[-1].append(o); x += w
        return out
    # cover
    c.setFillColor(TEAL); c.rect(0, 0, W, H, stroke=0, fill=1); y = 610
    for word, col in (('Questions', PINK), ('for Veola', APRICOT)):
        s = (R - L) / pdfmetrics.stringWidth(word, 'Big', 1); c.setFont('Big', s); c.setFillColor(col); c.drawString(L, y, word); y -= s * .92
    st['y'] = y + 20; white = HexColor('#ffffff')
    for t in ('Your website is built. It needs your answers before anyone else sees it.', f'Part 1 is {len(ASK)} questions we can talk through together. Part 2 is the emergency steps, the heart library and what the site says about you, for you to check as the nurse. Take your time with that one.', 'Type right on the page, or print it and write. Skip anything you’re not sure about. Please don’t write passwords or anybody’s medical details in here.'):
        text(t, size=16, lead=22, w=440, color=white); st['y'] -= 12
    for lab, nm in (('Date', 'date'), ('Who helped fill this in', 'helper')): st['y'] -= 8; text(lab, 'Bold', 13, color=white); st['y'] -= 3; entry(nm, lab, 1, w=300)
    turn()
    def part(title, sub): st['y'] -= 4; text(title, 'Big', 34, 36, color=TEAL); st['y'] -= 6; text(sub, size=14); st['y'] -= 20
    part('Part 1. Let’s talk', 'The small print under each question is what the site says today.')
    for i, (k, q, now, opts, fields) in enumerate(ASK, 1):
        rs = rows(opts) if opts else []; h = tall(q, 'Bold', 16.5, R - L - 30, 20) + tall(now, 'Text', 12, R - L - 30) + len(rs) * 27 + sum(25 + (24 if n == 1 else n * 21) for _, n in fields) + 12
        need(h); top = st['y']; text(str(i), 'Big', 19, 20, color=BERRY); st['y'] = top; text(q, 'Bold', 16.5, 20, x=L + 30)
        if now: text(now, size=12, x=L + 30, color=TEAL)
        st['y'] -= 4
        for r in rs:
            st['y'] -= 23; x = L
            for o in r: x = box(f'{k}.{re.sub(r"[^a-z0-9]+", "-", o.lower()).strip("-")}', f'{q} {o}', o, x, st['y'])
            st['y'] -= 4
        for j, (lab, n) in enumerate(fields): st['y'] -= 5; text(lab, 'Text', 12, 17); st['y'] -= 3; entry(f'{k}.text{j + 1}', f'{q} {lab}', n)
        st['y'] -= 24
    turn(); part('Part 2. Check it as the nurse', 'These are the site’s exact words. Tick one box for each. If something should change, say what.')
    for title, sub, items in review(site()):
        need(230); st['y'] -= 6; text(title, 'Big', 24, 27, color=BERRY); st['y'] -= 2; text(sub, size=13); st['y'] -= 14
        for k, name, paras, src in items:
            h = 24 + sum(tall(p, 'Text', 12.5) + 3 for p in paras) + (15 if src else 0) + 27 + 46
            need(h); text(name, 'Bold', 16.5, 22, color=TEAL)
            for p in paras: text(p, size=12.5); st['y'] -= 3
            if src: text('Source: ' + src, size=10.5, lead=14, color=TEAL)
            st['y'] -= 22; x = box(f'{k}.good', name + ': it’s right', 'It’s right', L, st['y']); box(f'{k}.change', name + ': change it', 'Change it', x, st['y']); st['y'] -= 5
            entry(f'{k}.note', name + ': what to change', 2); st['y'] -= 24
    foot(); c.save(); print(OUT, st['n'], 'pages')

def read(path):
    from pypdf import PdfReader
    got = {k: v.get('/V') for k, v in (PdfReader(path).get_fields() or {}).items()}
    if not got: sys.exit('No fill-in boxes found. If it was printed and scanned, or saved with “Print to PDF”, read the pages by eye.')
    slug = lambda o: re.sub(r'[^a-z0-9]+', '-', o.lower()).strip('-'); on = lambda k: str(got.get(k) or '/Off') not in ('/Off', 'Off', ''); t = lambda k: str(got.get(k) or '').replace('\r', '\n').strip()
    print('Date:', t('date') or '-', '| Helper:', t('helper') or '-'); blank = []
    for i, (k, q, _, opts, fields) in enumerate(ASK, 1):
        a = [o for o in opts if on(f'{k}.{slug(o)}')] + [f'{lab}: {t(f"{k}.text{j + 1}")}' for j, (lab, _) in enumerate(fields) if t(f'{k}.text{j + 1}')]
        if a: print(f'\n{i}. {q}\n   ' + '\n   '.join(a))
        else: blank.append(str(i))
    good, todo = 0, []
    for _, _, items in review(site()):
        for k, name, _, _ in items:
            if on(k + '.change') or t(k + '.note'): print(f'\nCHANGE {name} [{k}]: {t(k + ".note") or "(ticked, but no note)"}')
            elif on(k + '.good'): good += 1
            else: todo.append(name)
    print(f'\nApproved pages: {good}. Not checked yet: {", ".join(todo) or "none"}. Blank questions: {", ".join(blank) or "none"}.')

if __name__ == '__main__': read(sys.argv[2]) if sys.argv[1:2] == ['read'] and len(sys.argv) > 2 else build()

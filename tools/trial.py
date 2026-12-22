"""Optional browser trials. Run from the repo root with Playwright and Chromium installed."""
import os
import subprocess
import tempfile
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:18039'
def trial(browser, width):
    context = browser.new_context(viewport={'width':width,'height':900}, reduced_motion='reduce')
    page = context.new_page()
    page.set_default_timeout(3500)
    errors, writes = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda r: writes.append(r.url) if r.method == 'POST' else None)
    page.route('https://**', lambda r: r.abort())
    loc = page.locator
    for path in ('/', '/coaching','/meet','/members','/veola','/your-heart','/events','/heart-to-heart','/numbers','/emergency','/library','/watch','/take','/demo'):
        assert page.goto(base+path).status == 200, path
        page.evaluate('document.fonts.ready')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (path,width)
        if path == '/library':
            loc('#find').fill('statins')
            loc('#find').press('Enter')
            assert '#' in page.url
        if path == '/emergency':
            for _ in range(5):
                if loc('#pad .grip').count() >= 5: break
                loc('[data-v][aria-current=false]').first.evaluate('a=>a.click()')
            assert loc('#pad .grip').count() >= 5
        if path == '/numbers':
            loc('#sys').fill('125')
            loc('#dia').fill('80')
            loc('#bp').evaluate('f=>f.requestSubmit()')
            assert '125' in page.evaluate('JSON.stringify(localStorage)')
    def tab(name):
        loc('.demo nav a[href="#'+name+'"]').click()
        expect(loc('[data-panel='+name+']')).to_be_visible()
    first = loc('.sample').first
    first.locator('[data-like]').click()
    expect(first.locator('[data-like]')).to_have_text('♥ 13')
    first.locator('[data-bookmark]').click()
    loc('#order').select_option(label='Saved')
    expect(loc('#feed article:visible')).to_have_count(1)
    loc('#order').select_option(label='Unanswered')
    unanswered = loc('#feed article:visible')
    unanswered.locator('[data-reply]').click()
    unanswered.locator('textarea').fill('<b>practice only</b>')
    unanswered.locator('[data-send]').click()
    expect(unanswered.locator('[role=log] p')).to_have_text('<b>practice only</b>')
    tab('chat')
    loc('#suggest').click()
    loc('[data-panel=chat] [data-send]').click()
    expect(loc('.messages')).to_contain_text('extra chairs')
    tab('events')
    rsvp = loc('[data-rsvp]').first
    rsvp.click()
    expect(loc('[data-panel=events]')).to_contain_text('13 going including you')
    rsvp.click()
    expect(loc('[data-panel=events]')).to_contain_text('12 going')
    tab('news')
    loc('.demo summary').click()
    loc('.demo details a').click()
    expect(rsvp).to_be_visible()
    tab('forum')
    loc('#resetDemo').click()
    expect(loc('#feed article:visible')).to_have_count(4)
    assert not writes, writes
    page.goto(base+'/members')
    loc('form[action="/members/try"] button').click()
    expect(loc('#ab')).to_be_visible()
    loc('[data-ask=visit]').first.click()
    expect(loc('#view')).to_be_visible()
    page.goto(base+'/heart-to-heart')
    loc('#say [name=title]').fill('Potluck '+str(width))
    loc('#say textarea').fill('Who is bringing fruit?')
    loc('#say [name=name]').fill('Trial')
    loc('#say .go').click()
    expect(loc('.mine')).to_contain_text('Potluck '+str(width))
    admin = browser.new_page()
    admin.goto(base+'/admin')
    admin.fill('[name=password]', 'trial-only')
    admin.click('form[action="/admin/login"] button')
    admin.locator('form[action="/admin/post/live"] button').first.click()
    admin.wait_for_load_state()
    admin.close()
    page.goto(base+'/heart-to-heart?show=new')
    saved = loc('[data-save]').first
    expect(loc('.conv').first).to_contain_text('Potluck '+str(width))
    saved.click()
    page.reload()
    expect(saved).to_have_text('Saved')
    loc('#savedFilter').click()
    expect(loc('.conv:visible')).to_have_count(1)
    loc('.conv:visible a[href$="#say"]').click()
    expect(loc('#say [name=parent]')).to_have_count(1)
    assert not errors, errors
    print(width,'passed')
    context.close()

with tempfile.TemporaryDirectory() as data, sync_playwright() as pw:
    proc = subprocess.Popen(['node','server.js'],env=dict(os.environ, HOST='127.0.0.1',PORT='18039',
        DATA_DIR=data, PUBLIC_SITE='0', AI_LIVE='0', ADMIN_PASSWORD='trial-only'))
    try:
        for _ in range(50):
            if proc.poll() is not None: raise RuntimeError('trial server exited')
            try:
                with urlopen(base,timeout=1): break
            except OSError: time.sleep(.1)
        browser = pw.chromium.launch()
        for width in (390,1440,320,768):
            trial(browser,width)
        browser.close()
    finally:
        proc.terminate()
        proc.wait()

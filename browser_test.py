from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from os import environ
from playwright.sync_api import sync_playwright, expect

@contextmanager
def app():
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *_): pass
    root = Path(__file__).resolve().parent
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try: yield f'http://127.0.0.1:{server.server_port}'
        finally:
            server.shutdown()
            thread.join()

def capture(page, name):
    output = environ.get('SCREENSHOTS')
    if output:
        out = Path(output)
        out.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=out / f'{name}.png', full_page=True, animations='disabled')

with app() as url, sync_playwright() as p:
    opts = {'executable_path': environ['CHROMIUM_PATH']} if environ.get('CHROMIUM_PATH') else {}
    browser = p.chromium.launch(**opts)
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce', accept_downloads=True)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.goto(url)
    expect(page.locator('article')).to_have_count(4)
    expect(page.locator('#lead-heading')).to_have_text('Juniper Demo Bakery')
    capture(page, 'fieldnote-desktop')
    page.locator('#simulate').click()
    expect(page.locator('#lead-heading')).to_have_text('Maple Demo Cycle Shop')
    page.locator('#lead-status').select_option('Qualified')
    page.get_by_role('button', name='Use today').click()
    page.get_by_role('button', name='Save follow-up').click()
    expect(page.locator('#notice')).to_contain_text('now in Due now')
    page.locator('#due-jump').click()
    expect(page.get_by_role('button', name='Maple Demo Cycle Shop', exact=False)).to_be_visible()
    page.reload()
    expect(page.locator('#lead-status')).to_have_value('Qualified')
    expect(page.locator('#lead-followup')).to_have_value(page.evaluate('Inbox.date()'))
    page.locator('#file').set_input_files({'name':'bad.csv','mimeType':'text/csv','buffer':b'bad'})
    expect(page.locator('#notice')).to_contain_text('Import rejected')
    expect(page.locator('article')).to_have_count(5)
    page.locator('#file').set_input_files({
        'name':'demo.csv','mimeType':'text/csv',
        'buffer':b'business,contact,status,followup,notes\nJuniper Demo Bakery,Demo visitor 1,New,,Duplicate\nNew Demo,Sample X,New,,Test'
    })
    expect(page.locator('#review')).to_be_visible()
    expect(page.locator('#reviewRows input').first).not_to_be_checked()
    expect(page.locator('#reviewRows input').last).to_be_checked()
    page.locator('#confirmImport').click()
    expect(page.locator('article')).to_have_count(6)
    page.locator('#filter').select_option('Won')
    expect(page.locator('article')).to_have_count(1)
    page.locator('#search').fill('does not exist')
    expect(page.get_by_text('No enquiries match.')).to_be_visible()
    page.get_by_role('button', name='Clear filters').click()
    expect(page.locator('article')).to_have_count(6)
    page.get_by_text('Data tools', exact=True).click()
    with page.expect_download() as download:
        page.locator('#export').click()
    assert download.value.suggested_filename == 'local-business-inbox.csv'
    assert 'Maple Demo Cycle Shop' in download.value.path().read_text(encoding='utf-8')
    page.locator('#add').click()
    page.get_by_label('Business', exact=True).fill('Test Demo Shop')
    page.get_by_label('Contact (fictional)').fill('Demo contact')
    page.get_by_role('button', name='Save lead').click()
    expect(page.locator('#lead-heading')).to_have_text('Test Demo Shop')
    # Undo restores lead details and gives keyboard focus back to the restored row.
    page.get_by_role('button', name='Delete', exact=True).click()
    undo = page.get_by_role('button', name='Undo delete')
    expect(undo).to_be_focused()
    expect(page.get_by_text('Deleted Test Demo Shop.')).to_be_visible()
    expect(page.get_by_role('button', name='Test Demo Shop', exact=False)).to_have_count(0)
    capture(page, 'fieldnote-desktop-undo')
    page.keyboard.press('Enter')
    restored = page.get_by_role('button', name='Test Demo Shop', exact=False)
    expect(restored).to_be_focused()
    expect(undo).to_be_hidden()
    page.reload()
    expect(restored).to_be_visible()
    restored.click()
    page.get_by_role('button', name='Delete', exact=True).click()
    page.reload()
    expect(restored).to_have_count(0)
    expect(undo).to_be_hidden()
    assert not errors, errors
    for width in (320, 390, 768):
        phone = browser.new_page(viewport={'width':width,'height':844}, is_mobile=True, has_touch=True, device_scale_factor=1)
        phone.goto(url)
        assert phone.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'Overflow at {width}'
        if width == 390: capture(phone, 'fieldnote-phone')
        if width <= 700:
            phone.get_by_role('button', name='Juniper Demo Bakery', exact=False).click()
            expect(phone.locator('#lead-heading')).to_be_focused()
            expect(phone.locator('#list')).to_be_hidden()
            if width == 390: capture(phone, 'fieldnote-phone-detail')
            phone.get_by_role('button', name='Back to enquiries', exact=False).click()
            expect(phone.get_by_role('button', name='Juniper Demo Bakery', exact=False)).to_be_focused()
            if width == 390:
                phone.get_by_role('button', name='Juniper Demo Bakery', exact=False).click()
                phone.get_by_role('button', name='Delete', exact=True).click()
                mobile_undo = phone.get_by_role('button', name='Undo delete')
                expect(mobile_undo).to_be_in_viewport()
                expect(mobile_undo).to_be_focused()
                capture(phone, 'fieldnote-phone-undo')
                mobile_undo.click()
                expect(phone.get_by_role('button', name='Juniper Demo Bakery', exact=False)).to_be_focused()
        phone.close()
    browser.close()
print('Chromium checks passed: sample flow, status and follow-up, Due now, reload, CSV import/duplicates/rejection/export, add, filter/empty, desktop/mobile delete and undo, keyboard focus, mobile detail navigation, no overflow at 320/390/768.')

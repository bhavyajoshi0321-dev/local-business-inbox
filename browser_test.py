from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page()
    page.goto(Path('index.html').resolve().as_uri())
    assert page.locator('article').count()==4
    page.locator('article select').first.select_option('Won')
    page.reload()
    assert page.locator('article select').first.input_value()=='Won'
    page.locator('#file').set_input_files({'name':'bad.csv','mimeType':'text/csv','buffer':b'bad'})
    page.wait_for_function("document.querySelector('#notice').textContent.includes('Import rejected')")
    assert page.locator('article').count()==4
    page.locator('#file').set_input_files({'name':'demo.csv','mimeType':'text/csv','buffer':b'business,contact,status,followup,notes\nJuniper Demo Bakery,Sample contact 1,New,,Duplicate\nNew Demo,Sample X,New,,Test'})
    page.locator('#review').wait_for(state='visible')
    assert not page.locator('#reviewRows input').first.is_checked()
    assert page.locator('#reviewRows input').last.is_checked()
    page.locator('#confirmImport').click()
    page.reload()
    assert page.locator('article').count()==5
    page.locator('#filter').select_option('Won')
    assert page.locator('article').count()==2
    browser.close()
print('Chromium integration checks passed: status, reload persistence, invalid CSV, duplicate review, import and filter.')

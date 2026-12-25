"""Extract the actual packaged ZIP and open all six tools in Chromium."""
import argparse
import hashlib
import json
from pathlib import Path
import os
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
APP_TARGETS={
    'clipforge-studio':('#edit','#add'),
    'spriteworkbench':('#source-canvas','#demo-button'),
    'patchdeck':('#diff','#changeonly'),
    'schemacanvas':('#stage','#sql-tab'),
    'rowscope':('#workspace','#demo-button'),
    'scheduleforge':('#timeline','#add-event'),
}

EXTRA_TARGETS={
    'assetinspector':('#metric-total','#show-bounds'),
    'colorforge':('#ratio','#swap'),
    'formforge-studio':('#preview','#phone'),
    'jsonvista':('#metric-nodes','#mode-compare'),
    'workflow-sketch':('#board','#fit'),
}

def exercise(browser, url, screenshots, selected):
    extended=len(selected)>len(APP_TARGETS)
    targets={**APP_TARGETS,**EXTRA_TARGETS}
    context=browser.new_context(viewport={'width':1440,'height':940}, locale='ru-RU', timezone_id='UTC')
    hostname=urlparse(url).hostname
    assert hostname=='127.0.0.1'
    errors, unexpected, failed=[],[],[]
    page=context.new_page()
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('console',lambda message: errors.append(message.text) if message.type=='error' else None)
    context.on('request',lambda request: unexpected.append(request.url) if
               urlparse(request.url).hostname not in (hostname,None) else None)
    context.on('response', lambda response: failed.append((response.status,response.url)) if response.status>=400 else None)
    page.goto(url)
    expect(page.locator('h1')).to_contain_text('Offline Studio')
    expect(page.locator('a.card')).to_have_count(len(selected))
    if screenshots:
        page.screenshot(path=ROOT/'docs'/('extended-desktop.png' if extended else 'desktop.png'),full_page=True,animations='disabled')

    for slug in selected:
        entry,action=targets[slug]
        page.locator(f'[data-slug="{slug}"]').click()
        expect(page).to_have_url(url+'apps/'+slug+'/')
        expect(page.locator(entry)).to_be_visible()
        if slug=='clipforge-studio':
            expect(page.locator('#project-name')).to_be_visible()
            page.locator('#lang').click()
        else:
            page.locator(action).click()
        if slug=='schemacanvas':
            expect(page.locator('#sql-code')).to_contain_text('CREATE TABLE')
        if slug=='scheduleforge':
            expect(page.locator('#event-dialog')).to_be_visible()
            page.keyboard.press('Escape')
        page.goto(url)
    assert not errors, errors
    assert not unexpected, unexpected
    assert not failed, failed
    context.close()

    mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,
                               is_mobile=True,has_touch=True,locale='ru-RU')
    page=mobile.new_page()
    page.goto(url)
    expect(page.locator('a.card')).to_have_count(len(selected))
    assert page.evaluate('document.documentElement.scrollWidth === document.documentElement.clientWidth')
    if screenshots:
        page.screenshot(path=ROOT/'docs'/('extended-mobile.png' if extended else 'mobile.png'),full_page=True,animations='disabled')
    page.locator('[data-slug="scheduleforge"]').click()
    expect(page.locator('#agenda')).to_be_visible()
    mobile.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots',action='store_true')
    parser.add_argument('--extended',action='store_true',help='Test a package built with --extras.')
    args=parser.parse_args()
    files=[p for p in (ROOT/'dist').glob('oncilla-offline-studio-*.zip') if p.stem.endswith('-extended') == args.extended]
    assert len(files)==1,'Build exactly one ZIP with node build.mjs first.'
    package=files[0]
    sha_path=package.with_name(package.name+'.sha256')
    assert hashlib.sha256(package.read_bytes()).hexdigest()==sha_path.read_text().split()[0]
    with TemporaryDirectory(prefix='Oncilla Studio smoke ') as temp:
        with ZipFile(package) as archive:
            assert archive.testzip() is None
            for name in archive.namelist():
                assert name.startswith('Oncilla-Offline-Studio/') and '..' not in name.split('/')
            selected=json.loads(archive.read('Oncilla-Offline-Studio/routes.json'))['apps']
            archive.extractall(temp)
        installed=Path(temp)/'Oncilla-Offline-Studio'
        proc=subprocess.Popen(['node',str(installed/'server.mjs'),'--port=0'],cwd=installed,
                              stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
        try:
            label=proc.stdout.readline().strip()
            assert label.startswith('Oncilla Offline Studio · http://127.0.0.1:'),(label,proc.poll())
            url=label.split(' · ',1)[1]
            with sync_playwright() as runtime:
                browser=runtime.chromium.launch(
                    executable_path=os.getenv('ONCILLA_CHROMIUM') or None,
                    args=['--no-sandbox','--disable-dev-shm-usage'])
                exercise(browser,url,args.screenshots,selected)
                browser.close()
        finally:
            proc.terminate(); proc.wait(timeout=5)
    print(f'PASS: verified and unzipped release archive, loopback entry and all {len(selected)} Chromium apps; 390px launcher.')


if __name__=='__main__':
    main()

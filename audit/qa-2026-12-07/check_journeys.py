"""Read-only Numidea browser checks. Does not send messages or place orders.
Run: python -m pip install playwright && python -m playwright install chromium
Then: python check_journeys.py   (CHROME_PATH and BASE_URL are optional)
Expected to exit 1 until known release regressions are fixed.
"""
from pathlib import Path
from urllib.parse import urljoin, urlsplit, parse_qs
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE_URL','https://www.numedialab.dev/').rstrip('/')+'/'
results = []

def run_check(name, fn):
    try:
        passed, observed = fn()
        row = {'check':name,'result':'PASS' if passed else 'FAIL','observed':observed}
    except Exception as exc:
        row = {'check':name,'result':'ERROR','observed':str(exc)[:400]}
    print(json.dumps(row,ensure_ascii=False)); results.append(row)

def context(browser, lang='en', js=True):
    return browser.new_context(locale=lang, java_script_enabled=js, viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')

def visit(page, path):
    page.goto(urljoin(BASE,path), wait_until='domcontentloaded', timeout=20000)
    page.set_default_timeout(5000)

def cross(browser,lang):
    with context(browser,lang) as ctx:
        p=ctx.new_page();visit(p,lang+'/hub/lanterne/banque.html');a=p.locator('main a[href*="comptoir/"][href*="add="]').last;a.click();p.locator('#c-sum li').first.wait_for(state='attached');
        got=p.evaluate("""()=>({locale:document.documentElement.lang,direction:getComputedStyle(document.documentElement).direction,title:document.querySelector('h1').innerText,quantity:document.querySelector('#c-bag').innerText.split('\\n')[1]})""")
        return (got['locale']==lang and got['direction']==('rtl' if lang=='ar' else 'ltr') and got['quantity']=='1'),got

def portfolio(browser):
    with context(browser,'en',False) as ctx:
        p=ctx.new_page();visit(p,'scene/?lang=en#alliance');got={'lang':p.locator('html').get_attribute('lang'),'heading':p.locator('h1').first.inner_text(),'share_title':p.locator('meta[property="og:title"]').get_attribute('content') or ''};return got['lang']=='en' and not any('réalisations' in x.casefold() for x in (got['heading'],got['share_title'])),got

def menu(browser):
    with context(browser) as ctx:
        p=ctx.new_page();visit(p,'en/');m=p.locator('button.menu-toggle');m.focus();m.press('Enter');p.locator('#mobile-menu :focus').wait_for(state='attached');p.keyboard.press('Tab');trapped=p.evaluate("document.querySelector('#mobile-menu').contains(document.activeElement)");p.keyboard.press('Escape');p.locator('.menu-toggle:focus').wait_for(state='attached');return bool(trapped),{'tab_kept_focus_in_menu':trapped,'escape_restored_focus':True}

def quote(browser):
    with context(browser) as ctx:
        p=ctx.new_page();visit(p,'en/');p.evaluate("""()=>{const d=document.querySelector('#pricing details:has(#est-range)');if(d)d.open=true;for(const [n,v] of [['pr-cur','EUR'],['est-type','ecommerce'],['est-pace','rush']])document.querySelector(`#pricing input[name="${n}"][value="${v}"]`).click()}""");p.locator('#est-cta').evaluate('(a)=>a.click()');p.wait_for_function("document.querySelector('#f-message').value.includes('€')");
        # Preserve the first-party click handler, cancel the external navigation. No message is submitted.
        out=p.evaluate("""()=>{const a=document.querySelector('#form-wa-send');a.addEventListener('click',e=>e.preventDefault(),{once:true});a.click();const draft=document.querySelector('#f-message').value;return {draft, outgoing:new URL(a.href).searchParams.get('text')}}""");return out['draft'] in (out['outgoing'] or '') and '60 products' in out['draft'] and 'Accelerated' in out['draft'],out

if __name__=='__main__':
    with sync_playwright() as pw:
        opts={'headless':True}
        if os.environ.get('CHROME_PATH'):opts['executable_path']=os.environ['CHROME_PATH']
        b=pw.chromium.launch(**opts)
        try:
            for loc in ('en','ar'):run_check(f'{loc} lesson -> same-language service counter',lambda l=loc:cross(b,l))
            run_check('English portfolio language in HTML and share preview',lambda:portfolio(b))
            run_check('Mobile menu keyboard round-trip',lambda:menu(b))
            run_check('EUR e-commerce estimate -> WhatsApp draft',lambda:quote(b))
        finally:b.close()
    sys.exit(1 if any(x['result']!='PASS' for x in results) else 0)

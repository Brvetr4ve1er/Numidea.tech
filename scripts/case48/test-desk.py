"""Local Chromium touchscreen and keyboard smoke test for the portable desk."""
from pathlib import Path
from os import getenv
from playwright.sync_api import sync_playwright
import sys

out=Path(sys.argv[1] if len(sys.argv)>1 else '.tmp/case48').resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=getenv('CHROMIUM'))
    p=browser.new_page(has_touch=True,offline=True,viewport={'width':390,'height':844})
    p.set_default_timeout(6000)
    p.goto((out/'Missing-48000-DA-V5.html').as_uri()+'?lang=ar')
    p.locator('[data-act=quick]').tap()
    client=p.context.new_cdp_session(p)
    def drag(src,dst):
        first=p.locator(src)
        last=p.locator(dst)
        first.evaluate("el=>el.scrollIntoView({block:'start'})")
        def center(el):
            r=el.bounding_box()
            return [r['x']+r['width']/2,r['y']+r['height']/2]
        a,b=center(first),center(last)
        assert min(a[1],b[1])>0 and max(a[1],b[1])<844,(a,b)
        for t in range(6):
            client.send('Input.dispatchTouchEvent',{'type':'touchMove' if t else 'touchStart','touchPoints':[{'x':a[0]+(b[0]-a[0])*t/5,'y':a[1]+(b[1]-a[1])*t/5}]})
        client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        # Simulate a rapid tap after a drag.
        p.wait_for_timeout(80)
    def state():
        return p.evaluate("JSON.parse(localStorage.getItem('numidea.lanterne.48.v5'))")
    drag('[data-card="5"]','[data-card="2"]')
    assert state()['answers']['pair0']=='CF'
    p.locator('[data-act=arrange]').tap()
    drag('[data-card="0"]','[data-card="3"]')
    assert state()['slots'][0]==3
    drag('[data-card="2"]','[data-person="0"]')
    p.locator('[data-act=press]').tap()
    p.locator('[data-act=exit]').tap()
    assert state()['talk']==[0]
    for k in ['lead1','doc3','connect','doc4']:
        p.locator('[data-act='+k+']').press('Enter')
    assert state()['answers']['pair1']=='DE'
    p.reload()
    assert p.locator('.yarn path').count()==2
    assert p.locator('[data-card]').first.get_attribute('data-card')=='3'
    p.locator('[data-act=unlink]').press('Enter')
    assert p.locator('.yarn path').count()==1
    print('Desk drag, rearrangement, interview, keyboard, restore and unlink PASS')
    browser.close()

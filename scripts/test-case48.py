"""Run with Python Playwright and Chromium from the repository root."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
from os import getenv
import json

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/hub/case48/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=getenv('CHROMIUM'))
    for lang,width in [('en',1280),('fr',390),('ar',360)]:
        errors=[]
        p=browser.new_page(viewport={'width':width,'height':850})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(8000)
        def click(k):
            p.locator(f'[data-act="{k}"]').click()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(lang,k)
        def fill(k,v): p.locator(f'[data-id="{k}"]').fill(str(v))
        def pick(k,v): p.locator(f'[data-id="{k}"]').select_option(str(v))
        def state():return json.loads(p.evaluate("localStorage.getItem('numidea.lanterne.48.v5')"))
        p.goto(base+'?lang='+lang)
        assert p.locator('html').get_attribute('dir')==('rtl' if lang=='ar' else 'ltr')
        fill('name','Traveler <x>');fill('pet','Miso');click('path1');click('begin')
        click('line');assert p.locator('.react').count()==1
        click('ask0');click('exit');assert not state()['talk']
        fill('notes','PRIVATE')
        click('check');assert state()['step']==0
        for i in range(10):
            click('doc'+str(i))
            if i in (0,2,5):click('pin')
        click('check');assert state()['step']==0
        for w,d in enumerate([2,1,3]):
            click('doc'+str(d));click('ask'+str(w));click('press');click('exit')
        click('check');assert state()['step']==0
        for j,(a,b) in enumerate([(5,2),(4,3),(3,8),(2,0)]):
            click('lead'+str(j))
            if j==0:
                p.locator('[data-card="5"]').drag_to(p.locator('[data-card="2"]'))
            else:
                click('doc'+str(a));click('connect');click('doc'+str(b))
            assert state()['answers']['pair'+str(j)] in ['CF','DE','DI','AC']
        assert p.locator('.yarn path').count()==4
        click('check')
        p.reload()
        assert state()['step']==1 and p.locator('textarea').input_value()=='PRIVATE'
        def dial(k,v):
            p.locator(f'[data-dial="{k}"]').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",v)
        def clean():
            assert 'undefined' not in p.locator('.rig').inner_text()
        clean()
        click('check');assert state()['replay']['phase']==0
        r=state()['replay']
        dial('scan',-18);dial('lens',-r['cam']);click('check')
        clean()
        click('clip5');click('clip5')
        for i in [6,1,2,4,0,3]:click('clip'+str(i))
        p.reload()
        assert state()['replay']['film']==[6,1,2,4,0,3]
        click('check');clean()
        dial('send',3*((r['gate']-r['delay']-1)//3));click('check')
        assert state()['step']==2
        for j,mapping in enumerate(([3,0,2,1,3,3],[2,3,1,0,1,3])):
            clean()
            for i,dest in enumerate(mapping):
                if i==0 and lang=='en':
                    p.locator('[data-slip="0"]').drag_to(p.locator(f'[data-dest="{dest}"]'))
                else:
                    click('slip'+str(i));click('tray'+str(dest))
            assert state()['ledger']['costs' if j else 'book']==mapping
            if j==0:
                click('slip3');click('tray3');click('slip4');click('tray1')
                click('check');assert state()['ledger']['phase']==0
                click('slip4');click('tray3');click('slip3');click('tray1')
            click('check')
        clean()
        d=state()['ledger']
        crates=[(3,5,200),(3,3,700),(2,2,450),(2,4,100),(1,1,190),(1,2,80)]
        loads=[]
        for mask in range(64):
            ids=[i for i in range(6) if mask>>i&1]
            u,m,f=[sum(crates[i][j] for i in ids) for j in range(3)]
            if m<=d['capacity'] and f<=d['budget']:loads.append((2100*u-f,ids))
        click('check');assert state()['step']==2
        for i in max(loads)[1]:click('crate'+str(i))
        click('check');assert state()['step']==3
        click('call0');assert p.locator('section .notice').count()==0
        click('check');click('again');click('resume');assert state()['step']==3
        click('call2');click('check');click('resume');click('call1');pick('counter',1);pick('cause',1);pick('rule',2)

        fill('report','[B] R82 conflicts with [C] R28. Hold until the 36 000 credit matches order 417.')
        click('check');click('resume');assert state()['step']==3 and 'hearing' in state()
        p.reload()
        def hearing_answer(h):
            click('voice4');click('proof0');click('proof2');click('proof1');click('proof3')
            fill('sources','NL')
            kind,idx=h['kind'],h['target']
            pick('finding',kind);pick('exclude',idx if kind else 2)
            valid=[a for j,a in enumerate(h['values']) if not kind or j!=idx]
            actual=36000-sum(valid)
            hypothetical=36000-sum(a for a in valid if a<max(h['values']))
            fill('now',actual);fill('whatIf',9999);pick('action',int(actual==0))
            click('check');assert state()['step']==3 and state()['hearing']['values']==h['values']
            fill('whatIf',hypothetical);click('check')
        hearing_answer(state()['hearing']);click('resume')
        assert state()['step']==4
        click('check');assert state()['step']==4
        case=state()['exam']
        x=case['bank']+250+case['fee']-case['y']
        bal=case['price']-case['dep']-case['disc']-x
        other=case['other']-case['y']
        fill('hidden',x);fill('balance',bal);fill('second',other)
        fill('net',case['dep']+x-case['fee'])
        pick('release',{(True,True):2,(True,False):0,(False,True):1,(False,False):3}[bal==0,other==0])
        click('check');assert state()['step']==5
        with p.expect_download() as dl:click("export")
        data=dl.value.path().read_text()
        assert "<script" not in data and "PRIVATE" not in data and "R82" not in data and "Miso" in data
        p.context.grant_permissions(['clipboard-read','clipboard-write'])
        click('share')
        url=p.evaluate('navigator.clipboard.readText()')
        assert '#p=' in url and 'PRIVATE' not in url and 'R82' not in url
        q=browser.new_page()
        q.goto(url)
        assert q.locator('.pass .badge:not(.lock)').count()==5
        assert q.locator('x').count()==0
        assert not q.evaluate('localStorage.length')
        before=state()
        click('practice');click('voice2');click('proof0');fill('notes','trial')
        click('leaveTrial');assert state()==before and p.locator('.pass').count()==1
        click('tab1');click('next');assert state()['step']==5
        assert not errors,errors
        print(lang,width,'PASS')
        q.close();p.close()
    browser.close()
server.shutdown()

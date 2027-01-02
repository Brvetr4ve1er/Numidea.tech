"""Exercise the six ownership/reversal combinations against a packaged game."""
from pathlib import Path
from os import getenv
import sys
from playwright.sync_api import sync_playwright

out=Path(sys.argv[1] if len(sys.argv)>1 else '.tmp/case48').resolve()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=getenv('CHROMIUM'))
    for kind in range(3):
        for target in range(2):
            p=b.new_page(offline=True,viewport={'width':360,'height':800},reduced_motion='reduce')
            p.set_default_timeout(4000)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            lang=['en','fr','ar'][kind]
            p.goto((out/'Missing-48000-DA-V5.html').as_uri()+'?lang='+lang)
            if target==0:
                for n in [2,3]:
                    p.click(f'[data-act=train{n}]')
                    assert 'undefined' not in p.locator('.rig').inner_text()
                    if n==2:
                        p.click('[data-act=minusscan]')
                        assert p.locator('[data-dial=scan]').input_value()=='-1'
                    else:
                        p.click('[data-act=slip0]')
                        p.click('[data-act=tray3]')
                        assert 'R82' in p.locator('[data-act=tray3]').inner_text()
                    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    p.click('[data-act=backTrial]')
                    assert not p.evaluate('localStorage.length')
            # Fix the random inputs for a small 12,000 and a large 24,000 payment.
            p.evaluate("""([k,i])=>{const v=[...Array(6).fill(.5),(k+.1)/3,.51,.1,(i+.1)/2];Math.random=()=>v.shift()??.5}""",[kind,target])
            p.locator('[data-act=practice]').click()
            assert not p.locator('.badge,.pet').count()
            assert p.locator('.phone').evaluate('e=>getComputedStyle(e).animationName')=='none'
            due=0 if not kind else [12000,24000][target]
            alt=36000 if kind and target==0 else 24000
            p.evaluate("""answers=>{
              const click=k=>document.querySelector('[data-act='+k+']').click();
              click('proof1');click('proof3');
              for(const [key,v] of Object.entries(answers)){
                const input=document.querySelector('[data-id='+key+']');
                input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));
              }
              click('check');
            }""",dict(now=due,whatIf=alt,action=int(due==0),finding=kind,exclude=target if kind else 2,sources='LN'))
            p.click('[data-act=resume]')
            assert "undefined" not in p.locator("main").text_content()
            assert p.locator('section .paper b').all_text_contents()==[str(due)+' DA',str(alt)+' DA'],(kind,target)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            p.locator('[data-act=retryCase]').click()
            p.locator('[data-act=leaveTrial]').click()
            assert p.evaluate('localStorage.length===0')
            assert not errors,errors
            print(lang,kind,target,'PASS')
            p.close()
    p=b.new_page(offline=True,viewport={'width':360,'height':800})
    p.set_default_timeout(4000)
    p.goto((out/'Case-417-Moodboard-V5.html').as_uri()+'#call')
    assert p.locator('#files .rig').count()==18
    assert 'undefined' not in p.locator('#files').text_content()
    p.click('#ring')
    p.click('[data-lang=ar]')
    assert p.locator('#call .ar:visible').count()>=18
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    b.close()

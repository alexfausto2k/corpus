import sys,time,json
from playwright.sync_api import sync_playwright
ER=[]
def novo(b,w=390,h=844,tema='light',seed=None,s=1.5):
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=s,service_workers='block',color_scheme=tema,has_touch=w<1000);p=c.new_page();p.on('pageerror',lambda e:ER.append(str(e)[:400]));p.on('console',lambda m:m.type=='error' and 'TUNNEL' not in m.text and ER.append(m.text[:300]))
    p.goto('http://127.0.0.1:8521/#inicio');p.wait_for_timeout(2500);return p
if __name__=='__main__':
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);p=novo(b);J=p.evaluate
    J("location.hash='#flashcards-ms-mus'");p.wait_for_timeout(5000)
    for i in range(60):
        if not p.locator('#show').count(): break
        p.click('#show');p.wait_for_timeout(380)
        if i%9==0:print(i,p.inner_text('.sess-t header .num'),J("document.querySelector('.prg').style.transform"))
        g=0 if i in(0,1,4) else 3;p.click(f'[data-g="{g}"]');p.wait_for_timeout(60)
    p.wait_for_timeout(2500);p.screenshot(path='/tmp/f1.png');print(p.inner_text('.fse-t'))
    p.locator('.ferr section>button').nth(1).click();p.wait_for_timeout(1500);p.screenshot(path='/tmp/f2.png')
    p.locator('.on .fl a').first.click();p.wait_for_timeout(5000);print('teoria',J("location.hash"),J("scrollY"));p.screenshot(path='/tmp/f3.png');p.go_back();p.wait_for_timeout(3000);print('voltou',p.inner_text('.fse-t h1'))
    srs=J("JSON.stringify((JSON.parse(localStorage.getItem('corpus-v1'))||{}).srs)")
    p.click('#tenta');p.wait_for_timeout(1500);p.click('#show');p.wait_for_timeout(500);p.screenshot(path='/tmp/f4.png');k=0
    while p.locator('[data-g],#show').count() and k<12:
        if p.locator('#show').count():p.click('#show');p.wait_for_timeout(380)
        p.click('[data-g="%d"]'%(0 if k==0 else 2));p.wait_for_timeout(400);k+=1
    p.wait_for_timeout(2500);p.screenshot(path='/tmp/f5.png');print(p.inner_text('.fse-t'));p.wait_for_timeout(1200);print('agenda intacta',srs==J("JSON.stringify((JSON.parse(localStorage.getItem('corpus-v1'))||{}).srs)"));print(ER);b.close()

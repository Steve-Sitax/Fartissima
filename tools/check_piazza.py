"""Visual and gameplay smoke tests. Run with Python Playwright and npm run dev."""
from pathlib import Path
from playwright.sync_api import sync_playwright

shots = Path(__file__).parent / 'shots'
shots.mkdir(exist_ok=True)
chrome = Path('C:/Program Files/Google/Chrome/Application/chrome.exe')


def check(browser, phone):
    errors = []
    width, height = (844, 390) if phone else (1280, 720)
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=phone, is_mobile=phone)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.goto('http://127.0.0.1:5178/', wait_until='domcontentloaded')
    page.wait_for_function('!!window.__fartissima')
    page.evaluate('window.d=window.__fartissima;window.g=d.game;true')

    def shot(name):
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
        page.screenshot(path=shots / (('phone-' if phone else 'desktop-') + name + '.png'))
        assert not errors, errors
        print(width, name, page.evaluate('d.renderer.info.render.calls'), flush=True)

    def click(selector):
        page.tap(selector) if phone else page.click(selector)

    if phone:
        click('#btn-tapstart')
    shot('poster')
    click('#btn-start')
    page.wait_for_function('d.state==="choose"', timeout=60000)
    assert page.evaluate("""d.sfx.beds.length===2 && !d.sfx.buffers.has("amb_piazza") &&
        d.sfx.buffers.get("amb_water").duration > 13 && d.sfx.buffers.get("amb_crowd").duration > 23""")
    shot('heroes')
    click('#btn-go')
    page.wait_for_function('d.state==="play"')
    shot('opening')
    if phone:
        click('#t-fart')
    else:
        page.keyboard.down('f')
        page.wait_for_function('!!g.charge')
        page.keyboard.up('f')
    page.wait_for_function('g.liveCombo()?.score>0')
    page.evaluate("""() => {
      window.step = n => {for(let i=0;i<n;++i)g.update(1/30,{yaw:Math.PI})};
      step(45);
      g.gas.burp=g.hero.tank;
      g.gino.s.rot=Math.PI;
      g.charge={kind:'burp',amount:65,full:0};
      g.release();
      step(12);
    }""")
    shot('crowd')
    assert page.evaluate('''() => {
      const box = id => document.getElementById(id).getBoundingClientRect();
      const score = box('live-score');
      return score.left > box('meters').right && score.right < box('scores').left &&
        score.bottom < box('combo-timer').top &&
        (!document.getElementById('t-pause') || score.top > box('t-pause').bottom);
    }''')
    assert page.evaluate('g.chain.ems.length===2 && g.chain.ems[1].judge')
    page.evaluate('step(105);g.endRound("time")')
    click('#btn-rp-combo')
    click('#btn-rp-slow')
    assert page.evaluate('d.replay.speed===.5 && d.replay.chars.length===g.npcs.length+1')
    shot('slow-motion')
    click('#btn-rp-close')
    click('#btn-again')
    page.wait_for_function('d.state==="play"')
    assert page.evaluate('!g.best && !d.replay.group.children.length')
    if not phone:
        for kind in ['birds', 'windows', 'hazmat', 'firetruck']:
            page.evaluate("""kind=>{
              d.happen.clear();
              g.toxicEvent({ems:[]},kind);
              for(let i=0;i<130;i++) d.happen.update(1/30);
              // Fast-forward the DOM banner as well as the 3D event.
              document.getElementById('toasts').replaceChildren();
            }""", kind)
            shot(kind)
            page.evaluate('for(let i=0;i<185;i++)d.happen.update(1/30)')
            assert page.evaluate('d.happen.list.length===0')
        for hero, key in [('old','school'),('man','stag'),('boy','wedding')]:
            result=page.evaluate("""([hero,key])=>{
              g.reset(hero);
              g.startTroupe(key);
              const visitors=g.troupes[key].members;
              visitors.forEach((v,i)=>Object.assign(v.s,{x:i*.64-2,z:9}));
              g.burp(5);
              const first=g.chain.ems.at(-1);
              step(32);
              const reactions=visitors.map(v=>first.reacted.has(g.npcs.indexOf(v)) && v.s.pose);
              // A bystander with a selfie stick can end the chain between blasts.
              g.burp(5);
              const second=g.chain.ems.at(-1);
              if(first===second) throw Error('Missing second blast');
              step(32);
              const repeat=visitors.filter(v=>second.reacted.has(g.npcs.indexOf(v)));
              return {reactions,repeat:repeat.length};
            }""", [hero,key])
            print(hero,key,result,flush=True)
            assert all(result['reactions']), result
            assert not result['repeat']
            shot(key)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,
            args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        check(browser, False)
        check(browser, True)
        browser.close()

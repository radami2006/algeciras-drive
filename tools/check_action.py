"""After npm run build, run with Python, Playwright and local Chrome."""
from playwright.sync_api import sync_playwright
from serve import serve

with serve() as url, sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "?debug")
    page.wait_for_function("window.algeciras?.places && !document.querySelector('#intro')", timeout=90000)

    def visit(name):
        page.keyboard.press("m")
        page.locator("#places button").filter(has_text=name).click()
        page.wait_for_function("!mode && !flat")

    visit("Núcleo 4")
    assert page.evaluate("!resolveMove(-166,2500,angle,true)")
    page.keyboard.press("k")
    page.wait_for_function("algeciras.action.home.open && !algeciras.action.home.busy")
    assert page.evaluate("""() => {
        if (!resolveMove(-166,2500,angle,true)) return false;
        for (let i=0;i<110;i++) {speed=5; drive(1/90,true)}
        speed=0;
        return algeciras.action.home.inPorch(algeciras)
    }""")
    page.keyboard.press("f")
    page.evaluate("""() => {
        keys.w=true;
        for (let i=0;i<60;i++) walkStep(1/90);
        keys={}
    }""")
    page.keyboard.press("k")
    assert page.evaluate("""() => {
        const r=algeciras.action.interior;
        if (!r.position) return false;
        const walk=(key,n)=>{
          keys={[key]:true};
          for (let i=0;i<n;i++) r.step(1/90);
          keys={}
        };
        walk('w',159); walk('d',145); walk('w',210);
        if (r.position.y<3) return false;
        walk('s',210); walk('a',145); walk('s',159);
        return r.exit
    }""")
    page.keyboard.press("k")
    assert page.evaluate("!algeciras.action.interior.position")
    page.keyboard.press("r")

    def counter(name):
        visit(name)
        page.keyboard.press("f")
        assert page.evaluate("""name=>{
            const a=algeciras.action,s=a.shops.find(s=>s.name===name);
            const spot=resolveMove(s.x+2.1*Math.sin(s.yaw),s.z-2.1*Math.cos(s.yaw),0,true,true);
            if(!spot || !walker) return false;
            Object.assign(walker,spot);
            return true
        }""", name)
        page.keyboard.press("k")
        assert page.evaluate("""()=>{
            const r=algeciras.action.interior;
            if(!r.shop) return false;
            keys.w=true;
            for(let j=0;j<230;j++) r.step(1/90);
            keys={};
            return !!r.counter
        }""")

    for name in ("Estanco 17", "Don Caramelo"):
        counter(name)
        page.keyboard.press("k")
        assert page.evaluate("algeciras.action.wallet.motor===0 && algeciras.action.wallet.brakes===0")
        page.keyboard.press("l")
        assert page.evaluate("""name=>{
            const a=algeciras.action;
            for(let i=0;i<46;i++) a.tick(.1);
            if(!a.interior.counter || a.patrols.length) return false;
            a.interact();
            if(a.patrols.length!==1 || a.interior.position) return false;
            let foot=false;
            if(name==='Don Caramelo') walker.z+=500;
            for(let i=0;i<250 && a.police.stars;i++) {
              a.tick(.1);
              foot ||= !!a.patrols[0]?.officer;
            }
            return !a.locked && (name==='Estanco 17' ? foot && !a.cash : a.cash===260)
        }""", name)
        page.keyboard.press("r")

    # Reload resets shop cooldowns but keeps the money earned in the escape.
    def reload_game():
        page.reload()
        page.wait_for_function("window.algeciras?.action && !document.querySelector('#intro')", timeout=90000)

    reload_game()
    visit("Algerueda")
    page.evaluate("""()=>{
        for(let i=0;i<220;i++) {speed=5;drive(1/90,true)}
        speed=0;
    }""")
    page.keyboard.press("k")
    assert page.evaluate("algeciras.action.wallet.motor===1 && algeciras.action.cash===40")
    page.keyboard.press("k")
    assert page.evaluate("algeciras.action.wallet.motor===1 && algeciras.action.cash===40")
    page.evaluate("algeciras.action.wallet.cash+=180")
    page.keyboard.press("l")
    assert page.evaluate("algeciras.action.wallet.brakes===1 && algeciras.action.cash===40")
    reload_game()
    assert page.evaluate("algeciras.action.wallet.motor===1 && algeciras.action.wallet.brakes===1 && algeciras.action.cash===40")

    visit("Núcleo 4")
    assert page.evaluate("""()=>{
        const a=algeciras.action, police=a.police;
        police.alert(1);
        const unit=a.patrols[0];
        // At map-scale coordinates the residual above 2.9 can be too
        // small to change the patrol position in floating point.
        z=2502.9; unit.x=x; unit.z=2500;
        for(const v of [0,5,45,80]) {
            speed=v; unit.hit=0;
            police.contact(x,z);
            if(speed>v*.5 || !Number.isFinite(speed)) return false;
            const after=speed;
            police.contact(x,z);
            if(speed!==after) return false;
            a.tick(.016);
        }
        for(const [i,count] of [1,2,3,5,7].entries()){
            police.alert(i+1);
            if(police.stars!==i+1 || a.patrols.length!==count) return false;
        }
        speed=24; angle=.064;
        a.tick(.05);
        const interceptor=a.patrols.find(c=>c.role==='intercept');
        if(!interceptor?.target) return false;
        const block=a.patrols.find(c=>c.barricade.visible);
        if(!block) return false;
        police.contact(block.barricade.position.x,block.barricade.position.z);
        if(block.barricade.visible || speed>=10) return false;
        speed=0;
        for(let i=0;i<14;i++) a.tick(.1);
        const n=unit.officer;
        if(!n || police.targetAt(n.x,n.y+1,n.z)!==n) return false;
        police.damage(n,2);
        if(n.armor!==0 || n.hp!==2) return false;
        police.damage(n,1);
        if(n.hp!==1) return false;
        police.damage(n,1);
        a.tick(.1);
        return !n.hp && n.down>0 && police.stars===5 && a.patrols.length===7 &&
            a.patrols.every(c=>Number.isFinite(c.x+c.z));
    }""")
    reload_game()
    visit("Núcleo 4")
    page.keyboard.press("f")
    page.keyboard.press("h")
    assert page.evaluate("""()=>{
        if(!walker.crouched) return false;
        const police=algeciras.action.police;
        const h=elevation(x,z);
        angle=0;
        const p={x:x+2,z,y:h,crouched:true};
        const behind={x:x-3,z,y:h},side={x:p.x,z:z-3,y:h};
        if(!police.obscured(behind,p) || police.obscured(side,p)) return false;
        // Put a patrol on the same street with a clear view of the player.
        Object.assign(walker,{x:x+2,z,y:h});
        police.alert(2);
        const unit=police.patrols[0];
        Object.assign(unit,{x:x+.35,z:z-12,age:1,hit:2});
        for(let i=0;i<14;i++) police.update(.1,walker);
        if(!unit.officer || police.health>=100) return false;
        const before=police.health;
        Object.assign(unit.officer,{x:x-3,z,y:h});
        for(let i=0;i<8;i++) police.update(.1,walker);
        return police.covered && police.health===before;
    }""")
    page.keyboard.press("F2")
    assert page.evaluate("""() => {
        const a=algeciras.action,p=algeciras.police;
        if(!algeciras.admin.open) return false;
        p.setStars(7);
        a.tick(.05);
        if(a.police.stars!==7 || !p.units.length || a.patrols.length!==7) return false;
        p.setStars(0);
        return !a.police.stars && !a.patrols.length && !p.units.length;
    }""")
    assert not errors, errors
    print("House, shops, purchases, pursuits, collisions, roadblocks and officers passed.")
    browser.close()

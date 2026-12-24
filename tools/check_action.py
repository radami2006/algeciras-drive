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
        page.wait_for_function("!mode")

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

    for name in ("Estanco", "Don Caramelo"):
        visit(name)
        page.keyboard.press("f")
        assert page.evaluate("""name=>{
            const s=algeciras.action.shops.find(s=>s.name===name);
            const spot=resolveMove(s.x+2.35,s.z,0,true,true);
            if (!spot) return false;
            Object.assign(walker,spot);
            return true
        }""", name)
        page.keyboard.press("k")
        assert page.evaluate("""name=>{
            const a=algeciras.action;
            for (let i=0;i<33;i++) a.tick(.1);
            if (a.patrols.length!==1) return false;
            // Simulate getting far away for the second chase.
            if (name==='Don Caramelo') walker.z+=300;
            for (let i=0;i<170;i++) a.tick(.1);
            return !a.locked && a.cash===(name==='Estanco'?0:260)
        }""", name)
        page.keyboard.press("r")
    assert not errors, errors
    print("Gate, parking, stairs, exit, both robberies, arrest and escape passed.")
    browser.close()

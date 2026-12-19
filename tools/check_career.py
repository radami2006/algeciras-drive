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

    visit("Puerta Europa")
    page.evaluate("algeciras.action.wallet.cash=15000")
    press = page.keyboard.press

    def row(i):
        page.locator("#career article button").nth(i).click()

    def tab(name):
        page.locator("#career nav button").filter(has_text=name).click()

    press("k")
    for i in [1, 2, 0]:
        row(i)
    tab("Ropa")
    row(1)
    tab("Negocio")
    for i in [0, 1, 2]:
        row(i)
    tab("Trabajo")
    row(1)
    row(1)
    assert page.evaluate("""() => {
        const a=algeciras.action,c=a.career,start=a.cash;
        for(let i=0;i<3;i++){
            const t=c.destination();
            x=t.x;z=t.z;speed=0;a.interact();
        }
        c.tick(900);
        return [a.cash-start,c.state.earnings,c.state.job,c.active];
    }""") == [430, 220, 1, False]

    def reload_game():
        page.reload()
        page.wait_for_function("window.algeciras?.places && !document.querySelector('#intro')", timeout=90000)

    reload_game()
    assert page.evaluate("""() => {
        const s=algeciras.action.career.state;
        return [s.job,s.vehicle,s.outfit,s.earnings,s.owned.length]
    }""") == [1, "moto", "rojo", 220, 5]

    for plan in ["solo", "team"]:
        visit("Puerta Europa")
        assert page.evaluate("""team => {
            const a=algeciras.action,c=a.career;
            c.crime(3);
            for(let i=0;i<9;i++) c.arrest();
            if(c.jailed) return false;
            c.arrest();
            if(!c.jailed || c.state.jail<72) return false;
            if(team) a.secondary();
            const stops=team?[[-5,4],[5,3],[0,-7]]:[[-5,-4],[5,3],[4,-5],[0,-7]];
            for(const [x,z] of stops){
                Object.assign(a.interior.position,{x,z});
                a.interact();
            }
            return !c.jailed && a.police.stars===2 && c.state.arrests===0;
        }""", plan == "team")
        reload_game()

    visit("Puerta Europa")
    press("i")
    tab("Encargos")
    row(0)
    assert page.evaluate("""() => {
        const a=algeciras.action,c=a.career,start=a.cash;
        for(let i=0;i<3;i++){
            const t=c.destination();
            x=t.x;z=t.z;speed=0;a.interact();
        }
        return c.active && !c.destination() && a.police.stars>=2 && a.cash===start;
    }""")
    assert not errors, errors
    print("Shopping, job, business, storage, both escapes and race pursuit passed.")
    browser.close()

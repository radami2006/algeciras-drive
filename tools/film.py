"""Look at the scenes of a mission without playing it, after `npx vite build`:

    python tools/film.py H04                     every scene of the mission
    python tools/film.py H04 open close          only those (or the id of a step)
    python tools/film.py H04 open --every 3      one shot in three
    python tools/film.py H04 --out C:/tmp/x      where the pictures go

Needs Playwright and Chrome. For each scene it writes one sheet with a picture of
every shot, numbered (the first number is the shot, then its first line), and it
prints the shots whose camera was blocked and any error of the page. The pictures
go to the temporary folder of the system unless --out says otherwise: they do not
belong in the repository. --js FILE plays the scene written there instead, a
module with `export default {scene, lines, hour}`.
"""
import argparse, io, math, os, sys, tempfile
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
from serve import serve

a = argparse.ArgumentParser(); a.add_argument('mission'); a.add_argument('parts', nargs='*'); a.add_argument('--every', type=int, default=1)
a.add_argument('--out', default=os.path.join(tempfile.gettempdir(), 'levante-escenas')); a.add_argument('--wide', type=int, default=640); a.add_argument('--js')
a = a.parse_args(); os.makedirs(a.out, exist_ok=True)
sys.stdout.reconfigure(encoding='utf-8')

with serve() as url, sync_playwright() as pw:
    page = pw.chromium.launch(channel='chrome', args=['--mute-audio']).new_page(viewport={'width': 960, 'height': 540})
    page.on('pageerror', lambda e: print('ERROR', e)); page.on('console', lambda m: m.type == 'error' and print('ERROR', m.text))
    page.goto(url + '?debug')
    page.wait_for_function("window.algeciras?.story && !document.querySelector('#intro') && !document.body.hasAttribute('data-loading')", timeout=120000)
    page.evaluate("() => { const h = algeciras; h.audioOff = true; const t = h.story.tick; h.story.tick = dt => false }")
    if a.js:
        parts = ['prueba']; page.evaluate("async text => { window.prueba = (await import(URL.createObjectURL(new Blob([text], {type: 'text/javascript'})))).default }", open(a.js, encoding='utf-8').read())
    else:
        parts = a.parts or page.evaluate("id => algeciras.story.parts(id)", a.mission)
    for part in parts:
        ok = page.evaluate("p => { const h = algeciras; if (prueba.hour !== undefined) h.setHour(prueba.hour, true); return h.cinema.play(prueba.scene, {lines: prueba.lines, title: 'Prueba'}) }", part) if a.js else page.evaluate("([m, p]) => algeciras.story.show(m, p)", [a.mission, part])
        if not ok: print(part, 'cannot be shown'); continue
        try: page.wait_for_function("!algeciras.cinema.on || algeciras.cinema.film.phase === 'play'", timeout=60000)
        except Exception: print(part, 'does not start', page.evaluate("algeciras.cinema.film?.phase")); continue
        n = page.evaluate("algeciras.cinema.film?.shots.length || 0"); pics = []
        for i in range(0, n, a.every):
            # Nobody walks between two pictures: each shot runs one second and a half by itself.
            page.evaluate("i => { const c = algeciras.cinema; c.film.dark = 0; c.cut(i); c.film.shot.t = 99; c.film.shot.open = c.film.shot.open || .01; for (let k = 0; k < 45 && c.film?.i === i; k++) { c.step(1 / 30) } }", i)
            page.wait_for_timeout(120)
            info = page.evaluate("() => { const f = algeciras.cinema.film; return f && {clear: f.clear, line: f.order.get(f.shot.say?.[0]), on: f.shot.on || ''} }")
            if not info: break
            if info['clear'] < 1: print(f"{part} shot {i} ({info['on']}): blocked, {info['clear']:.2f} free")
            pics.append((f"{i} · {'' if info['line'] is None else info['line']}", Image.open(io.BytesIO(page.screenshot())).convert('RGB')))
        page.evaluate("algeciras.cinema.stop()"); page.wait_for_timeout(300)
        if not pics: print(part, 'no pictures'); continue
        W, H = a.wide, a.wide * 9 // 16
        for s in range(0, len(pics), 12):
            some = pics[s:s + 12]; cols = min(3, len(some)); sheet = Image.new('RGB', (W * cols, H * math.ceil(len(some) / cols)))
            for k, (name, pic) in enumerate(some):
                x, y = k % cols * W, k // cols * H; sheet.paste(pic.resize((W, H)), (x, y)); ImageDraw.Draw(sheet).text((x + 8, y + 6), name, fill='white', stroke_width=2, stroke_fill='black', font_size=20)
            path = os.path.join(a.out, f"{a.mission}-{part}{'-' + str(s // 12 + 1) if len(pics) > 12 else ''}.jpg"); sheet.save(path, quality=84); print(path, f'{len(some)} shots')

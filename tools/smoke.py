"""Run with Python, Playwright and an installed Chrome after `npm run build`.

Use --standalone to check the portable offline file from `npm run build:portable`.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
import sys
from playwright.sync_api import sync_playwright
from serve import ROOT, serve

with TemporaryDirectory() as isolated, serve() as url, sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width":1280,"height":720})
    # The game leaves the pointer alone when a script drives the browser; here,
    # without a window, capturing it is part of what is checked.
    page.add_init_script("Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false})")
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    target = url + "?debug"
    if "--standalone" in sys.argv:
        portable = Path(isolated) / "Algeciras Drive.html"
        shutil.copyfile(ROOT / "dist" / "Algeciras Drive.html", portable)
        target = portable.as_uri() + "?debug"
        page.context.set_offline(True)
        page.on("request", lambda r: errors.append(r.url[:100])
                if not r.url.startswith((portable.as_uri(), "data:", "blob:")) else None)
    page.goto(target)
    page.wait_for_function("typeof frameId !== 'undefined' && !frameId && renderer.info.render.frame > 0 && !opening",
                           timeout=90000)
    page.wait_for_function("!document.getElementById('intro') && !document.body.hasAttribute('data-loading')")
    if page.evaluate("quality!=='high'"):
        page.keyboard.press("Escape")
        page.click('[data-quality="high"]')
        page.click("#resume")
        page.wait_for_function("!frameId && !low")
    # Check the offline distant mesh and the deck on the land side of the
    # balustrade. The 6 m raster previously submerged part of the promenade.
    assert page.evaluate("""() => {
        const rock=panoramaLevels[1].attributes.position;
        let summit=0;
        for(let i=0;i<rock.count;i++) {
            if (rock.getX(i)>6750 && rock.getX(i)<10250 && Math.abs(rock.getZ(i))<3150)
              summit=Math.max(summit,rock.getY(i))
        }
        for(const z of [-960,-990,-1010,-1050,-1090,-1140,-1180,-1230]){
            const x=promenadeAxis(z), shore=wallLine(z);
            if(Math.abs(elevation(x,z)-elevation(x+11,z))>.18 ||
               !resolveMove(x+9,z,0,true) || resolveMove(shore+2,z,0,true)) return false
        }
        return summit>423 && summit<427 && horizon.geometry===panoramaLevels[1] &&
               cityOutline.geometry.index.count>25000 && orthophoto.image.width===2181
    }""")
    assert page.evaluate("near.s.name.includes('Arriete') && !parkedCars.some(c=>c.x < -670 && c.z < -900 && c.z > -1260 && c.x > -713)")
    assert page.evaluate("""() => {
        if (seafrontNorth===seafrontSouth || crossings.length<300) return false;
        const row = parkedCars.filter(c=>c.z < -524 && c.z > -665 && c.x < -482 && c.x > -590);
        const east = row.filter(c=>nearest(c.x,c.z).s.route===seafrontNorth);
        const west = row.filter(c=>nearest(c.x,c.z).s.route===seafrontSouth);
        return east.length>15 && west.length>15 &&
          row.every(c=>nearest(c.x,c.z).dist>6.8) &&
          [seafrontNorth,seafrontSouth].every(r=>r.oneWay && r.lanes===2 &&
            r.parts.every((s,i)=>i===0 || Math.abs(s.start-r.parts[i-1].start-r.parts[i-1].d)<1e-6));
    }""")
    page.evaluate("spawn(-504,-354,.06)")
    page.wait_for_function("!frameId && !queue.length")
    # Check the three shared vehicle models and their street-level placement.
    assert page.evaluate("""() => {
        const models=new Set();
        const ids = new Set();
        for(const vehicle of fleetDraws){
            if(!vehicle.visible) continue;
            const matrix=new THREE.Matrix4();
            for(let i=0;i<vehicle.count;i++){
                vehicle.getMatrixAt(i,matrix);
                const [x,y,z]=matrix.elements.slice(12,15);
                if(Math.abs(y-elevation(x,z))>.04) return false;
                const car=vehicle.userData.cars[i];
                if(ids.has(car)) return false;
                ids.add(car);
                const d=car.bounds.center.distanceTo(camera.position);
                const lod=d<27?3:d<49?2:d<105?1:0;
                if(vehicle.geometry!==fleetModels[car.model][lod]) return false;
            }
            models.add(vehicle.geometry);
        }
        return models.size>=3
    }""")
    page.evaluate("spawn()")
    page.wait_for_function("!frameId && !queue.length")
    # Flight streams independently, including while jumping on the atlas.
    parked = page.evaluate("[x,z,angle,view]")
    page.keyboard.press("f")
    page.wait_for_function("mode==='flight' && !car.visible && !$('flightHelp').hidden")
    page.keyboard.press("1")
    page.wait_for_function("camera.position.x===-1008 && lastChunk===key(-1008,-832)")
    eye = page.evaluate("camera.position.y")
    page.keyboard.down("e")
    page.wait_for_function("camera.position.y > " + str(eye + .5))
    page.keyboard.up("e")
    page.keyboard.down("w")
    page.wait_for_function("camera.position.z < -833")
    page.keyboard.up("w")
    page.mouse.move(400, 350)
    page.mouse.down()
    page.mouse.move(475, 390)
    page.mouse.up()
    page.wait_for_function("camera.rotation.y < .1 && camera.rotation.x < -.4")
    page.keyboard.press("h")
    assert page.evaluate("$('flightHelp').hidden && !car.visible")
    page.keyboard.press("h")
    page.keyboard.press("m")
    page.click("#mapMe")
    assert page.evaluate("atlasView.x===camera.position.x && atlasView.z===camera.position.z && !frameId")
    page.locator("#places button").nth(13).click()
    page.wait_for_function("mode==='flight' && camera.position.x===-508 && !car.visible")
    mini=page.locator("#mini").bounding_box()
    page.mouse.click(mini["x"]+mini["width"]*.5, mini["y"]+mini["height"]*.4, button="right")
    page.wait_for_function("mode==='flight' && camera.position.z < -290")
    assert page.evaluate("[x,z,angle,view]") == parked
    expected=page.evaluate("freeSpot(camera.position.x,camera.position.z,-flight.yaw)")
    yaw=page.evaluate("-flight.yaw")
    page.keyboard.press("f")
    page.wait_for_function("!mode && car.visible && lastChunk===key(x,z)")
    assert page.evaluate("[x,z,angle,speed]")==[expected["x"],expected["z"],yaw,0]
    page.evaluate("spawn()")
    assert page.evaluate("[x,z,angle,view]") == parked
    page.wait_for_function("!frameId")
    idle = page.evaluate("renderer.info.render.frame")
    page.wait_for_timeout(175)
    assert page.evaluate("renderer.info.render.frame") == idle
    # Leave from the cockpit, walk around, then restore the same view.
    page.keyboard.press("c")
    page.keyboard.press("c")
    page.wait_for_function("view===2 && cabin.visible")
    page.keyboard.press("g")
    page.wait_for_function("walker && exterior.visible && !cabin.visible && !frameId")
    assert page.evaluate("outsideCoupe(walker.x,walker.z) && accessibleFromCar(walker.x,walker.z)")
    page.keyboard.press("Enter")
    page.wait_for_function("!walker && cabin.visible")
    page.click("#vehicle")
    page.keyboard.press("c")
    page.wait_for_function("driver && driver.visible")
    # Real pointer lock, with motion after the button is already up.
    yaw=page.evaluate("walker.yaw")
    page.mouse.click(568,322)
    page.wait_for_function("document.pointerLockElement===$('game')",timeout=5000)
    page.mouse.move(640,350)
    page.wait_for_function("yaw=>Math.abs(walker.yaw-yaw)>.1",arg=yaw,timeout=5000)
    page.mouse.move(568,322)
    page.keyboard.press("m")
    page.wait_for_function("!document.pointerLockElement && mode==='map'")
    page.keyboard.press("m")
    page.keyboard.down("w")
    page.wait_for_function("hypot(walker.x-x,walker.z-z)<2.8")
    page.keyboard.up("w")
    assert page.evaluate("outsideCoupe(walker.x,walker.z)")
    page.keyboard.down("Shift")
    page.keyboard.down("s")
    page.wait_for_function("hypot(walker.x-x,walker.z-z)>5")
    page.keyboard.up("s")
    page.keyboard.up("Shift")
    page.keyboard.press("g")
    assert page.evaluate("!!walker")
    page.keyboard.press("m")
    page.locator("#places button").first.click()
    page.wait_for_function("walker && walker.z < -3400 && !frameId")
    assert page.evaluate("[x,z,angle,0]") == parked
    page.keyboard.press("r")
    page.wait_for_function("!walker && !driver.visible && cabin.visible && !frameId")
    page.keyboard.press("c")
    page.keyboard.press("c")
    assert page.evaluate("[x,z,angle,view]") == parked
    page.keyboard.down("Shift")
    page.wait_for_function("boost===1 && speed>11 && !$('turbo').hidden")
    page.keyboard.up("Shift")
    page.wait_for_function("flameTime>0 && exhaustFlames.visible",timeout=3000)
    page.wait_for_function("flameTime===0 && !exhaustFlames.visible && $('turbo').hidden")
    page.evaluate("spawn()")
    page.keyboard.press("Escape")
    page.click('[data-quality="low"]')
    page.click("#resume")
    page.wait_for_function("low && !mode && horizon.geometry===panoramaLevels[0] && !bayTarget")
    page.keyboard.down("w")
    page.wait_for_function("speed > 4")
    page.keyboard.press("g")
    assert page.evaluate("!walker && speed>1.2")
    print("Moving FPS (Low)",page.evaluate("""async () => {
        let start=performance.now(), n=0, active=true;
        function count(){if(active){n++; requestAnimationFrame(count)}}
        requestAnimationFrame(count);
        await new Promise(resolve=>setTimeout(resolve,3000));
        active=false;
        return Math.round(1000*n/(performance.now()-start))
    }"""))
    page.keyboard.up("w")
    assert page.evaluate("z < -1060")
    page.keyboard.down("a")
    page.wait_for_function("angle < -.1")
    page.keyboard.up("a")
    page.keyboard.down("Space")
    page.wait_for_function("speed===0")
    page.keyboard.up("Space")
    page.keyboard.down("s")
    page.wait_for_function("speed < -1")
    page.keyboard.up("s")
    page.keyboard.press("r")
    assert page.evaluate("speed===0 && near.dist < .01")
    for i in range(page.locator("#places button").count()):
        page.keyboard.press("m")
        page.locator("#places button").nth(i).click()
        page.wait_for_function("!mode && lastChunk===key(x,z) && !queue.length")
        assert page.evaluate("near.dist<2.1 && renderer.info.render.triangles>1000")
        page.keyboard.press("g")
        assert page.evaluate("walker && accessibleFromCar(walker.x,walker.z)"), i
        page.keyboard.press("g")
        assert page.evaluate("!walker")
    # Follow the mapped centrelines in both directions. The southern port
    # branch starts on another deck, not on the ground.
    road_errors=page.evaluate("""() => {
      const failures=[];
      for (const tr of passages.values()) for (const dir of [1,-1]) {
        let track=dir>0 && tr===portBranch ? southDeck : null;
        const order=dir>0 ? tr.sections : tr.sections.slice().reverse();
        trace: for (const q of order) for (let i=.1;i<q.d;i+=.5) {
          const t=dir>0 ? i : q.d-i;
          const X=q.a.x+t*q.dx,Z=q.a.z+t*q.dz;
          const hit=resolveMove(X,Z,atan2(dir*q.dx,-dir*q.dz),false,false,track);
          if (hit?.track!==tr || hit.contact || !Number.isFinite(deckHeight(X,Z,tr))) {
            failures.push([tr.id,dir,q.a.s+t,hit?.track?.id]);
            break trace
          }
          track=hit.track
        }
      }
      return failures
    }""")
    assert not road_errors, road_errors
    assert page.evaluate("""() => {
      if (guardrailStats.metres<10000 || passages.size<26) return false;
      const tunnel=passages.get(1);
      spawn(...places[15].slice(1));
      keys.w=true;
      for (let i=0;i<900 && x>-1220;i++) drive(1/90);
      keys.w=false;
      if (carPassage!==tunnel || x>-1220 || elevation(x,z)-deckHeight(x,z,tunnel)<5 ||
          resolveMove(x,z,angle)?.track) return false;
      reset();
      render();
      const ground=deckHeight(x,z,tunnel);
      if (carPassage!==tunnel || camera.position.y>=ground+5.2) return false;
      toggleVehicle();
      if (walker?.track!==tunnel) return false;
      toggleVehicle();
      toggleFlight();
      fly(0,performance.now(),true);
      toggleFlight();
      return carPassage===tunnel && !walker && !flight
    }""")
    # Click into open terrain, zoom around the cursor, drive without any
    # nearby road and use the recovery control.
    page.keyboard.press("m")
    bounds=page.locator("#big").bounding_box()
    X=bounds["x"]+bounds["width"]*(.5+(-6000+3800)*.058/900)
    Z=bounds["y"]+bounds["height"]*(.5+(1000-1800)*.058/900)
    page.mouse.move(X,Z)
    page.mouse.wheel(0,-120)
    page.wait_for_function("atlasView.scale > .058")
    page.mouse.click(X,Z)
    page.wait_for_function("!document.getElementById('target').hidden")
    assert "Altitud" in page.locator("#mapHint").inner_text()
    assert page.evaluate("mode==='map'")
    # Dragging pans the atlas without choosing a new destination.
    view = page.evaluate("atlasView.x")
    page.mouse.move(X,Z); page.mouse.down(); page.mouse.move(X+60,Z+40,steps=5); page.mouse.up()
    assert page.evaluate(f"atlasView.x < {view} && mode==='map'")
    page.click("#go")
    page.wait_for_function("!mode && lastChunk===key(x,z)")
    assert page.evaluate("!near && insideTown(x,z) && elevation(x,z)>200")
    assert page.is_visible("#toast")
    before = page.evaluate("[x,z]")
    mini = page.locator("#mini").bounding_box()
    page.mouse.click(mini["x"]+mini["width"]*.5, mini["y"]+mini["height"]*.4, button="right")
    assert page.evaluate("([X,Z]) => Math.abs(Math.hypot(x-X,z-Z)-40)<4 && !mode && speed===0",before)
    assert page.evaluate("""() => {
        const X=x,Z=z;
        angle=Math.PI/2;keys.w=true;
        for(let i=0;i<270;i++)drive(1/90);
        keys.w=false;
        return hypot(x-X,z-Z)>12 && insideTown(x,z)
    }""")
    page.keyboard.press("r")
    assert page.evaluate("near.dist<1 && speed===0")
    checks=page.evaluate("""() => {
      const results=[];
      for(const [X,Z,a] of [[-300,3720,1.56],[-803,-510,2.7],[-645,-145,0],[-485,-280,1.57]]){
        let start=freeSpot(X,Z,a);
        if(!start)return false;
        x=start.x;z=start.z;angle=a;speed=0;keys.w=true;
        for(let i=0;i<110;i++)drive(1/90);
        keys.w=false;
        results.push(hypot(x-start.x,z-start.z)>2 && insideTown(x,z))
      }
      // A street can be exited, but the fountain, bay and municipal edge are solid.
      spawn(-508,-288,Math.PI/2);keys.w=true;
      for(let i=0;i<175;i++)drive(1/90);
      keys.w=false;
      return results.every(Boolean) && x>-500 && !freeSpot(3000,0,0) &&
        !resolveMove(-654,-129,0,true) && !resolveMove(-500,-1200,0,true)
    }""")
    assert checks
    # Confirm that the mesh, car and longitudinal acceleration share the DEM.
    result = page.evaluate("""() => {
        const [name,X,Z,a]=places[2];
        spawn(X,Z,a); render();
        const hill=elevation(x,z),grade=slope(x,z,a),pitch=car.rotation.x;
        const coast=elevation(-660,-1050),plaza=elevation(-623,-140);
        const patch=chunks.get(chunkKey(key(x,z),true)).children[0];
        const ray=new THREE.Raycaster(new THREE.Vector3(x,1000,z),new THREE.Vector3(0,-1,0));
        const surface=ray.intersectObject(patch)[0].point.y;
        speed=10;drive(.01);const uphill=speed;
        spawn(X,Z,a+Math.PI);speed=10;drive(.01);const downhill=speed;
        return {hill,grade,pitch,coast,plaza,surface,uphill,downhill}
    }""")
    print("Terrain", result)
    assert 2 < result["coast"] < 6 and 14 < result["plaza"] < 20
    assert 42 < result["hill"] < 60 and result["grade"] > .02
    assert abs(result["hill"] - result["surface"]) < .005
    assert result["pitch"] > 0 and result["uphill"] < result["downhill"]
    page.keyboard.press("c")
    page.keyboard.press("v")
    assert page.evaluate("view===1 && sound")
    page.wait_for_function("audio.state==='running' && motor.output.value>.1")
    page.keyboard.press("Escape")
    assert page.is_visible("#menu")
    page.wait_for_function("motor.output.value<.001")
    # A level, obstruction-free acceleration and brake run, independent of
    # street layout or frame rate. Verify the signal the engine produces.
    run=page.evaluate("""async () => {
        speed=0;
        const gears=new Set();
        let sprint=0, stop=0;
        for(let i=0;i<90*36;i++){
          powertrain(1/90,0,true,false,false);
          if(!sprint && speed*3.6>=100) sprint=(i+1)/90;
          gears.add(gearIndex)
        }
        const peak=speed*3.6;
        for(let i=0;i<90*15;i++) powertrain(1/90,0,true,false,false,true);
        const boosted=speed*3.6;
        powertrain(1/90,0,false,false,false);
        const coasting=speed*3.6;
        let pops=0;
        while(speed>68) powertrain(1/90,0,false,false,false);
        while(speed>0 && stop<10) {
          const before=gearIndex;
          powertrain(1/90,0,false,true,false);
          if(gearIndex<before && flameTime>0) pops++;
          stop+=1/90
        }
        const ctx=new OfflineAudioContext(1,44100,44100);
        const engine=engineAudio(ctx);
        engine.output.value=.53;
        engine.exhaust.gain.value=.45;
        engine.intake.gain.value=.22;
        engine.exhaust.oscillator.frequency.value=40;
        engine.intake.oscillator.frequency.value=40.12;
        const pcm=(await ctx.startRendering()).getChannelData(0);
        let sum=0,amp=0;
        for(const v of pcm){sum+=v*v; amp=max(amp,abs(v))}
        return {sprint,peak,boosted,coasting,stop,pops,gears:gears.size,amp,rms:Math.sqrt(sum/pcm.length)}
    }""")
    print("Drivetrain and audio",run)
    assert 3<run["sprint"]<6 and 240<run["peak"]<250 and run["gears"]==6
    assert 300<run["coasting"]<run["boosted"]<310 and run["pops"]==5
    assert 3<run["stop"]<5 and .005<run["rms"]<run["amp"]<1
    corners=page.evaluate("""() => {
        const saved=[x,z,angle,camAngle], result=[];
        for(const v of [5,20,35,60]) {
          [x,z,angle,camAngle]=[-667,-952,.09,.09];
          steer=0;
          keys.d=true;
          for(let i=0;i<27;i++) {
            speed=v;
            drive(1/90,false)
          }
          result.push(Math.round((angle-.09)*180/PI))
        }
        [x,z,angle,camAngle]=saved;
        speed=steer=0;
        keys={};
        return result
    }""")
    print("Turn after 300 ms at 18, 72, 126 and 216 km/h (degrees)",corners)
    assert corners[0]>=18 and corners[1]>=18 and corners[2]>=13 and 6<=corners[3]<corners[2]
    page.click('[data-quality="lite"]')
    page.click("#resume")
    page.wait_for_function("lite && !frameId && !shadowTarget && !bayTarget && activeCells.size===9")
    assert page.evaluate("$('game').width===640")
    page.keyboard.press("Escape")
    # Exercise sustained overload and recovery without relying on machine speed.
    assert page.evaluate("""async () => {
        for(let i=0;i<80;i++) sampleFrame(70);
        if(level!==presets.lite)return false;
        await graphics('auto');
        setLevel(presets.high);
        cooldown=0;
        const start=level;
        sampleFrame(500);
        if(level!==start)return false;
        for(let i=0;i<26;i++) sampleFrame(50);
        const reduced=level;
        for(let i=0;i<650;i++) sampleFrame(16);
        return reduced<start && level>reduced
    }""")
    assert not errors, errors
    print("All checks passed.")
    browser.close()

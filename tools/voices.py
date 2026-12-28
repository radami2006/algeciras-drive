"""Synthesise the spoken lines with Qwen3-TTS: python tools/voices.py [--all] [--stage DIR] [--cast]

Needs qwen-tts, faster-whisper, imageio-ffmpeg (Python 3.12) and node. The
models (Apache 2.0, about 9 GB) are fetched from https://huggingface.co/Qwen the
first time. It runs on the processor: about five seconds per second of speech.

Every character has an invented voice, made once from the description in CAST
and kept in tools/voces/<who>.mp3, from which all of its lines are then read.
Where CAST gives a range in Hz, the voice is made again until its median pitch
falls inside. --cast stops once the voices are made, to hear them first.
Each reading is transcribed and repeated when the words do not match.

Writes public/voces/<id>.mp3, src/story/voices.js (which file belongs to which
line) and docs/GUION.md (the script to record from). A file that is already
there stays as it is unless --all is given, so that a real recording saved under
the same name is never overwritten. When a line's text changes, delete its file
and run this again. To change a voice, delete its file in tools/voces too.
With --stage, new readings wait in DIR and move to the game when all are done.
"""
import argparse, difflib, gc, json, os, re, shutil, subprocess, sys, tempfile, time, unicodedata
import imageio_ffmpeg, librosa, numpy as np, soundfile as sf, torch
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT, REFS = os.path.join(ROOT, 'public', 'voces'), os.path.join(ROOT, 'tools', 'voces')
BATCH = 7
SPAIN = ' Native speaker of European Spanish from Spain, natural conversational acting, not a narrator.'
# description, what the voice says when it is made, and its range of pitch in Hz
CAST = {
    'Saúl': ('Hombre joven madrileño de 23 años, voz de hombre adulto, tono bajo, natural y cercana, conversación cotidiana, un poco tímido. Español peninsular nativo, sin acento extranjero.', 'Llevo once años apuntando el viento en una libreta. No sé, me gusta. Mañana por la tarde entra levante, aunque la radio diga que no.', (90, 150)),
    'Nerea': ('Woman of 30, boat mechanic. Clear, firm medium female voice, direct, quick and ironic, warm underneath.', 'Fue el primero que monté yo sola. Tenía diecinueve años y sonaba como una moto.', (175, 245)),
    'Curro': ('Man of 57, fisherman. Deep, rough, weathered male voice, tired, slow and proud, short of words.', 'Un barco es un barco. Lo pagó tu madre fregando portales, y lo sé mejor que tú.', (75, 130)),
    'Grillo': ('Young man of 22, cheeky, big-hearted and restless. Bright, high, lively male voice, talks fast, always about to laugh.', '¿Cómo que qué hamburguesa? ¡Mi furgoneta! Te lo he contado veinte veces.', (130, 215)),
    'Encarna': ('Woman of 64, retired school cook. Low, slightly husky, motherly female voice, unhurried, stern and tender.', 'En esta mesa se come y luego se discute. Y el que no quiera, que friegue.', (150, 215)),
    'Toñi': ('Woman of 45, foreman of dock workers. Strong, slightly hoarse female voice, brisk, frank and sure of herself.', 'La lista no la hago yo. Pero cada mañana empiezo por el final, a ver si estás.', (160, 225)),
    'Chano': ('Man of 60, watchmaker. Warm, measured, velvety baritone male voice, precise and polite, almost fatherly, never raises it.', 'La gente cree que un reloj sirve para saber la hora. Sirve para no llegar tarde.', (80, 135)),
    'Cotán': ('Man of 50, second-hand car dealer. Soft-spoken, low, dry male voice, slow, calm and bitter, very polite.', 'Un coche viejo no te engaña. Te dice lo que le duele si sabes escucharlo.', (85, 140)),
    'Medrano': ('Man of 52, hotel owner. Jovial, resonant, slightly nasal male voice, a salesman who talks too much and laughs at his own jokes.', 'Hombre, por favor, sentaos, que hoy invita la casa. La casa soy yo, claro.', (100, 165)),
    'Rovira': ('Man of 53, police inspector. Flat, gravelly, low male voice, bored and cynical, smoker, unhurried.', 'Yo a tu padre lo conozco desde hace mucho. No me obligues a conocerte a ti.', (75, 130)),
    'Quiroga': ('Woman of 41, Civil Guard sergeant. Firm, low and clear female voice, serious, honest, restrained emotion.', 'Llevo doce años guardando esto en un cajón, y no hay noche que no me acuerde.', (160, 220)),
    'Quiroga joven': ('Woman of 29, radio operator on night duty. Clear, light female voice, professional but anxious, hurried.', 'Embarcación, le recibo muy mal. Repita su posición, por favor. Le escucho.', (190, 260)),
    'Samira': ('Woman of 47, shipowner from Tangier who speaks perfect Spanish. Deep, elegant, unhurried female voice, serene and sharp.', 'En mi casa primero se toma el té. Los números no se enfrían, el té sí.', (155, 215)),
    'Tessa': ('Woman of 33, accountant. Light, precise, quick female voice, ironic and nervous under the surface.', 'Firma donde están las pegatinas amarillas. No hace falta que lo leas entero.', (185, 255)),
    'Chiqui': ('Man of 27, drummer in a carnival band. Hoarse, warm, low tenor male voice, usually funny, today almost whispering.', 'El bombo pesa poco. Lo que pesa es llevarlo despacio.', (95, 160)),
    'Quini': ('Man of 35, crooked errand man. Thin, scratchy male voice, low and confidential, almost whispering.', 'Chano está viejo. Lo que no le cuentas no le duele.'),
    'Dani': ('Young man of 22, fisherman. Warm, open, cheerful tenor male voice, cold and out of breath but trying to sound calm.', 'Oye, Cabo, si me oyes, no es culpa tuya, eh. Hoy no soplaba. Lo dijiste bien.', (110, 175)),
    'Loli': ('Woman of 50, mother and cleaner. Soft, broken, tired female voice, low, exhausted by grief, gentle.', 'Mi niño te quería mucho. Pasa, hijo, no te quedes ahí en la puerta.', (165, 230)),
    'Patrón': ('Man of 44, boat skipper. Very deep, low-pitched, thick and rough bass male voice, blunt and tired, speaks calmly, never shouting.', 'Con esta mar no sale nadie. Y el que salga, que deje las llaves en casa.', (85, 150)),
    'El de la lancha': ('Man of 39, tough boatman. Harsh, deep male voice, curt and impatient.', '¿Y este quién es? Aquí no se viene a mirar. O empujas o te bajas.', (80, 140)),
    'Matón': ('Man of 38, hired thug. Very deep, low-pitched, rough and hoarse bass male voice, blunt and threatening, never shouting.', 'El chico. Queremos hablar con el chico. Vosotros dos, cerradle por detrás.', (75, 150)),
    'Uno de los hombres': ('Man of 33, local dock thug. Medium-low, slightly hoarse male voice, tired and unsure under a hard tone, quiet, never shouting.', 'Señora, métase en su casa. No es cosa suya. Apártese, por favor.', (85, 165)),
    'Rosa': ('Woman of 34, mechanic\'s wife, worn out and firm. Warm mid-pitched female voice, low volume, practical, never shouting.', 'Que suba la niña. Tú lo cuentas y luego duermes. Cinturón, cariño.', (150, 260)),
    'Recadero': ('Man of 28, errand man of a gang. Nasal, tense tenor male voice, dry and jittery, never shouting.', 'Subid por detrás, por las piedras. Yo no me quedo aquí. Déjalo y corre.', (105, 190)),
    'Vigilante': ('Man of 55, private security guard. Tired, thick, low-pitched male voice, more bored than angry.', 'Eh. Ahí no se puede estar. ¿Y esa alarma? Ve tú a mirar.', (95, 170)),
    'Tendero': ('Man of 61, greengrocer at a market stall. Loud, chesty, warm male voice of a street seller, haggling with good humour.', 'Cuatro cajas, de aquí allí. Quince euros. Y no me corras, que ruedan.', (90, 165)),
    'Radio': ('Woman of 35, local radio announcer reading the weather forecast. Clear, bright, even and professional female voice.', 'Poniente flojo en el Estrecho. Buen día para salir a la mar.', (165, 250)),
    'Chico': ('Chico español de 20 años, voz masculina joven y clara, nervioso y educado. Castellano peninsular nativo, sin acento extranjero.', 'Buenas tardes. Me han dicho que aquí hacía falta alguien que supiera estar callado.', (105, 190)),
    'Castañera': ('Mujer española de 58 años, vendedora de castañas en la calle. Voz femenina madura, cálida y algo ronca, con sorna y cariño. Castellano peninsular nativo, sin acento extranjero.', 'Castañas calentitas, que el frío no perdona. ¿Cuántos cucuruchos te pongo?', (150, 225)),
    'Yunes': ('Boy of 17 from Tangier who speaks quick Spanish with a light Moroccan accent. Bright, boastful, breathless young male voice.', 'Desde esa azotea hasta la otra hay tres metros, y yo los salto con chanclas.', (130, 210)),
    'Hamido': ('Man of 64, master shipwright from Tangier who speaks good Spanish with a Moroccan accent. Deep, dry, unhurried male voice.', 'La madera te dice por dónde quiere ir. Tú solo tienes que no llevarle la contraria.', (75, 130)),
    'Olmo': ('Man of 47, plain-clothes policeman. Heavy, mocking, slow male voice, smoker.', 'Llevamos toda la mañana andando, y a mí no me gusta andar.', (80, 135)),
    'Cidón': ('Man of 33, plain-clothes policeman. Thin, sly, nasal male voice, quick.', 'Yo no he dicho nada. Yo solo digo lo que veo, y veo mucho.', (105, 175)),
    'Chispa': ('Man of 27, boat skipper from La Línea. Bright, excitable, fast Andalusian male voice, always shouting a little over an engine.', 'Yo lleno la barca antes de que tú acabes de contar los bultos.', (115, 185)),
    'Rita': ('Woman of 38, boat skipper from Palmones. Low, calm, dry Andalusian female voice, sure of herself.', 'Esa barra la he cruzado yo de noche y con niebla, y con siete años.', (155, 220)),
    'Baena': ('Man of 44 from Algeciras, a hired tough who talks quietly. Thick, tired, low Andalusian male voice.', 'Yo no pregunto. A mí me dan una calle y una hora, y con eso me sobra.', (80, 135)),
    'Lucho': ('Man of 29 from La Línea, nervous. Thin, hushed, quick Andalusian male voice.', 'Es que yo prefiero saberlo antes. Luego pasan cosas y me coge sin cenar.', (110, 180)),
    'Gruista': ('Man of 52, driver of port machinery, shouting down from a cab. Rough, loud Andalusian male voice.', 'Desde aquí arriba no se ve nada, y abajo no se oye nada.', (90, 160)),
    'Ferrer': ('Man of 36, plain-clothes Civil Guard officer. Clear, even baritone male voice, patient, tired and firm, never shouting.', 'Llevo tres semanas comiendo bocadillos en el coche. No me lo pongas más difícil.', (90, 150)),
    'Pitaluga': ('Man of 67, shopkeeper from Gibraltar who speaks Andalusian Spanish. Hoarse, jolly, thick male voice, teasing.', 'Esta calle la he visto yo con burros, con marineros y con cruceros.', (85, 150)),
    'Bossano': ('Woman of 70, elegant lady from Gibraltar who speaks Andalusian Spanish. Thin, bright, polite female voice with irony.', 'El reloj de pared lo arregló él, y desde entonces no discute con nadie.', (165, 240)),
    'Agente': ('Man of 38, Civil Guard officer. Loud, firm and commanding male voice, official tone.', '¡Alto, Guardia Civil! Pare el motor y ponga las manos donde pueda verlas.'),
    # The street (src/story/street.js): passers-by, police and the keepers of the gun shops.
    'Señora': ('Woman of 66, neighbour who says what she thinks. Mature, slightly raspy, chesty female voice, brisk and scolding with affection.', 'Yo a este barrio lo quiero mucho, pero hay días que se merece una regañina.', (150, 225)),
    'Mujer': ('Woman of 33, office worker on her way home. Clear, light, smooth female voice, quick, dry and unimpressed.', 'Salgo del trabajo, pierdo el autobús y encima me sonríe la vida. Qué bien.', (185, 265)),
    'Hombre': ('Man of 46, heavy-set delivery driver. Very deep, low-pitched, chesty bass male voice, calm and deadpan.', 'Llevo media hora buscando sitio y ya le he cogido cariño a la rotonda.', (75, 130)),
    'Abuelo': ('Man of 76, retired railwayman. Old, dry, cracked, low male voice, slow, with a mocking calm.', 'En mis tiempos esto era todo campo. Bueno, campo y una gasolinera.', (80, 155)),
    'Chaval': ('Young man of 20, student. Youthful tenor male voice, relaxed, a little sleepy, absent-minded and friendly.', 'Tenía que estudiar esta tarde, pero la tarde no ha puesto de su parte.', (110, 180)),
    'Policía': ('Woman of 36, police officer. Firm, low, resonant female voice, authoritative and dry, used to giving orders.', 'Documentación, por favor. Y no me cuente su vida, que la mía es más larga.', (160, 235)),
    'Guardia': ('Man of 47, veteran Civil Guard sergeant. Very deep, low-pitched, gravelly male voice, commanding, serious and tired.', 'Buenas tardes. Apague el motor. Tengo toda la tarde y ninguna gana.', (75, 135)),
    'Armera': ('Woman of 41, owner of a gun shop. Warm, husky contralto female voice, self-assured, slow and amused.', 'Aquí se viene con calma. Las prisas, en la tienda de enfrente.', (145, 215)),
    'Maestro': ('Man of 68, old gunsmith. Low, hoarse, grumbling male voice, very slow and unhurried, short of words.', 'Esto lo arreglo yo, pero mañana. Hoy ya lo he arreglado todo.', (75, 145)),
    'Cazador': ('Man of 52, burly hunter and shopkeeper. Very deep, low-pitched, warm and round baritone male voice, relaxed, unhurried and good-humoured, never shouting.', 'Pasa y siéntate, que te cuento cómo se me escapó el jabalí más grande del monte.', (85, 155)),
    # The car radio (src/story/radio.js).
    'Locutor': ('Man of 44, late-night radio host. Deep, velvety, close-miked low male voice, relaxed, dry and complicit.', 'Buenas noches a los que trabajan y a los que hacen como que duermen. Seguimos.', (75, 135)),
    'Locutora': ('Woman of 48, morning radio host. Warm, sunny, smiling, slightly husky female voice, close and familiar.', 'Buenos días, vida. El café está puesto y aquí hay música para todo el patio.', (155, 235)),
}
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
# More threads than this are no faster: they wait for the memory, and for each other.
torch.set_num_threads(min(6, torch.get_num_threads()))


def load(name):
    return Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-' + name, device_map='cpu', dtype=torch.float32, attn_implementation='sdpa')


def plain(text):
    text = unicodedata.normalize('NFD', text.lower())
    return re.sub(r'[^a-z0-9 ]', '', ''.join(c for c in text if not unicodedata.combining(c)))


def heard(ear, path, text):
    said = ' '.join(s.text for s in ear.transcribe(librosa.load(path, sr=16000)[0], language='es', beam_size=3)[0])
    return difflib.SequenceMatcher(None, plain(text).replace(' ', ''), plain(said).replace(' ', '')).ratio(), said.strip()


def pitch(path):
    """Median pitch of the voiced part, in Hz."""
    wav, sr = librosa.load(path, sr=16000)
    return float(np.nanmedian(librosa.pyin(wav, fmin=60, fmax=450, sr=sr)[0]))


limit = lambda text: min(700, 60 + 3 * len(text))


def best(ear, text, path, read, tone_range=None, first=None):
    """Read a line up to three times; keep the take that is understood best.
    `first` is a take already read. With a range of pitch, up to eight, and those outside it count less."""
    top = float('-inf')
    for seed in range(7, 15 if tone_range else 10):
        if first:
            wavs, sr, first = *first, None
        else:
            torch.manual_seed(seed)
            wavs, sr = read(text, limit(text))
        take = path + '.wav'
        sf.write(take, wavs[0], sr)
        long = len(wavs[0]) / sr
        score, said = heard(ear, take, text)
        # Far too long for its words: it has rambled or left a silence.
        if long > 2.5 + len(text) * .13:
            score -= .3
        if tone_range:
            hz = pitch(take)
            print('  toma', seed, round(hz), 'Hz', round(score, 2), flush=True)
            score -= max(0, tone_range[0] - hz, hz - tone_range[1]) / 60
        if score > top:
            top, words, length = score, said, long
            trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03'
            tone = f'highpass=f=70,{trim},areverse,{trim},areverse,loudnorm=I=-18:TP=-2:LRA=7,aresample=24000'
            subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', take, '-af', tone, '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', path], check=True)
        os.remove(take)
        if score > .85:
            break
    return top, words, length


def main(every, stage, cast_only):
    os.makedirs(OUT, exist_ok=True); os.makedirs(REFS, exist_ok=True)
    stage = stage or OUT
    os.makedirs(stage, exist_ok=True)
    # Tells tools/lines.mjs --write to wait while the numbers are in use.
    with open(os.path.join(tempfile.gettempdir(), 'levante-voices.pid'), 'w') as f:
        f.write(str(os.getpid()))
    lines = json.loads(subprocess.run(['node', os.path.join(ROOT, 'tools', 'lines.mjs')], capture_output=True, encoding='utf-8', check=True).stdout)
    for who in {line['who'] for line in lines} - set(CAST):
        print('sin voz:', who)
    lines = [line for line in lines if line['who'] in CAST]
    ear = WhisperModel('small', device='cpu', compute_type='int8')
    ref = {who: os.path.join(REFS, unicodedata.normalize('NFD', who.lower()).encode('ascii', 'ignore').decode() + '.mp3') for who in CAST}
    missing = [who for who in CAST if not os.path.exists(ref[who])]
    with torch.inference_mode():
        if missing:
            maker = load('VoiceDesign')
            for who in missing:
                look, text, *tone_range = CAST[who]
                result = best(ear, text, ref[who], lambda t, n: maker.generate_voice_design(text=t, language='Spanish', instruct=look + SPAIN, max_new_tokens=n), *tone_range)
                print('voz', who, result, flush=True)
            del maker; gc.collect()
        if cast_only:
            return
        todo = [line for line in lines if (every or not os.path.exists(os.path.join(OUT, line['id'] + '.mp3'))) and (stage == OUT or not os.path.exists(os.path.join(stage, line['id'] + '.mp3')))]
        if todo:
            reader = load('Base')
            # Lines of one voice and about the same length are read together, which
            # takes little longer than one of them; what fails is read again alone.
            todo.sort(key=lambda line: (list(CAST).index(line['who']), len(line['text'])))
            done, who = 0, None
            while done < len(todo):
                if todo[done]['who'] != who:
                    who = todo[done]['who']
                    prompt = reader.create_voice_clone_prompt(ref_audio=ref[who], ref_text=CAST[who][1])
                read = lambda t, n: reader.generate_voice_clone(text=t, language='Spanish', voice_clone_prompt=prompt, max_new_tokens=n)
                some, start = [line for line in todo[done:done + BATCH] if line['who'] == who], time.time()
                texts = [line['text'] if line['text'][-1] in '.?!…' else line['text'] + '.' for line in some]
                torch.manual_seed(7)
                wavs, sr = read(texts, max(map(limit, texts)))
                for line, text, wav in zip(some, texts, wavs):
                    score, said, long = best(ear, text, os.path.join(stage, line['id'] + '.mp3'), read, first=([wav], sr))
                    done += 1
                    print(f"{done}/{len(todo)} {'' if score > .75 else 'REVISAR '}{line['id']} {score:.2f} {long:.1f}s | {text} | {said}", flush=True)
                print(f'  {len(some)} en {time.time() - start:.0f}s', flush=True)
    if stage != OUT:
        for line in lines:
            new = os.path.join(stage, line['id'] + '.mp3')
            if os.path.exists(new):
                shutil.copy(new, OUT)
    for old in set(os.listdir(OUT)) - {line['id'] + '.mp3' for line in lines}:
        print('sin uso:', old)
    with open(os.path.join(ROOT, 'src', 'story', 'voices.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Written by tools/voices.py: line key -> file in public/voces.\nexport const voices = {\n')
        f.write(',\n'.join(f"  '{line['key']}': '{line['id']}'" for line in lines) + '\n};\n')
    with open(os.path.join(ROOT, 'docs', 'GUION.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('# Guion para grabar\n\nLo escribe `tools/voices.py`. Cada frase tiene su archivo en `public/voces/`. Para cambiar la voz sintética por una '
                'grabación, se guarda en MP3 (mono) con ese mismo nombre; el código no cambia. Solo voces de quien haya dado permiso: la web es pública.\n')
        for who in dict.fromkeys(line['who'] for line in lines):
            own = [line for line in lines if line['who'] == who]
            f.write(f'\n## {who} ({len(own)})\n\n| Archivo | Frase |\n|---|---|\n' + ''.join(f"| `{line['id']}.mp3` | {line['text']} |\n" for line in own))
    files = [os.path.join(OUT, line['id'] + '.mp3') for line in lines]
    print(len(lines), 'frases,', len(todo), 'nuevas,', sum(map(os.path.getsize, files)) // 1024, 'KB')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--all', action='store_true'); p.add_argument('--stage'); p.add_argument('--cast', action='store_true')
    a = p.parse_args()
    main(a.all, a.stage, a.cast)

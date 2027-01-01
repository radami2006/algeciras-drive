# Algeciras Drive

Play online at **https://radami2006.github.io/algeciras-drive/**. GitHub Pages serves the `gh-pages` branch. Each push to `main` builds the game with GitHub Actions and publishes it there, and `npm run deploy` does the same from a local copy.

The same site also serves **Algeciras Drive.html**, a portable file with all code, city data, terrain, textures, fonts and license notices. You can download it, move it to another folder or computer and play offline. The attribution links are optional. WebGL 2 enables 3D.

The game needs WebGL 2 and DecompressionStream; without them it says so on the loading screen. All runtime assets are included.

## Driving

- W/S or ↑/↓ to accelerate, brake and reverse. A/D or ←/→ to steer.
- The five-speed gearbox shifts by itself. X requests an earlier downshift when it is safe for the engine. V toggles the sound.
- Each vehicle has its own weight, power, brakes and grip (`src/vehicle/kinds.js`). Cars stay on the ground: a crest can lift them, and one that ends up in the sea sinks.
- Space applies the handbrake. R centers the car on the nearest street.
- Click the scene to capture the mouse. Move it to look around without dragging. Click again to center the driving camera. Esc releases the cursor. Dragging, Q/E and touch controls also work. C cycles through four driving views.
- M opens the map with 22 fast-travel stops. Drag to pan, scroll to zoom, then select a destination and confirm it with Enter or the travel button. Right-click the minimap for a nearby jump. Opening the map releases the cursor.

## On foot and in flight

- Stop and press F or Enter, or tap the door icon. Use WASD to walk, Shift to run and the mouse or arrow keys to look around. In 3D, C switches between eye level and third person. The car stays parked, including when you travel on the map. Follow the arrow and use F nearby to get back in, or press R to return from anywhere.
- In 3D, G starts free flight. Use WASD, E to climb, Q to descend, Shift for speed and the mouse or arrows to look around. Press 1, 2 or 3 for Reconquista, Plaza Alta or Mercado Torroja. H hides the flight display. M and the minimap move the camera while keeping you in flight.
- Press G again to start driving below the camera, facing the direction you are looking. The game checks for a clear landing within 75 m. If there is no safe spot, stay in flight and use M to move back over land.

## Graphics and performance

Press P or Esc to pause. Choose a graphics mode in the pause menu. The browser remembers the choice when local storage is available.

- **Auto** starts from a hardware estimate and adapts resolution and scenery to sustained frame times. Manual modes stay fixed.
- **High** keeps the full scenery radius, 2048-pixel shadows, local reflections on the paint and glass, and bay reflections. The long edge is capped at 1720 pixels.
- **Low** uses a 960-pixel cap, a shorter scenery radius, smaller shadows and sky reflections.
- **Lite** uses a 640-pixel cap, nine nearby tiles, simpler materials and contact shadows.

The city streams in 120 m cells with four levels of detail: complete, lighter from about 120 m and again from 240 m, and beyond that the buildings alone with their real walls, roofs and colours. Only the farthest houses are plain volumes. The graphics card classifies the ground from the aerial photo when it can, with the same method on the processor as a fallback, and distant buildings share a few buffers so that each material is drawn in one call.

The loading screen uses a muted local video of in-game camera orbits around the Punta Carnero lighthouse, Plaza Alta and Mercado Torroja. It starts once the code has arrived and stops as soon as the foreground is ready. Reduced motion, data saving and computers with little memory use a still image.

The renderer sleeps when menus are open and when the page is hidden, and draws 30 frames a second after a minute without input. The pause menu can limit the frames to 60 or 30 per second, which saves battery. Auto starts at the level that suits the graphics card, remembers where it settled, and gives up edge smoothing before resolution.

Photographs and relief travel as files of their own. After the first visit a small worker (`public/sw.js`) keeps the files of the current build, so that the next visits only ask for the page. On phones and computers with 4 GB or less, the page drops its copy of what the graphics card already holds. To measure moving frame times locally with Python, Playwright and Chrome, run `npm run build`, then `python tools/benchmark.py`. Use `--short` for three shorter routes, `--quality high` for a single preset or `--standalone` for the portable build. `python tools/smoke.py` was written for an earlier version of the game: it now gets past its first wait, but most of its checks no longer apply.

You can leave the streets and drive over beaches, squares, parks and hillsides. The map selects the nearest clear patch when a click falls inside a building. The coastline, municipal boundary, buildings and parked vehicles have collision geometry. Small decorative features such as plants and street furniture are passable.

This is a stylized arcade free drive. Some streets are widened and unmodelled crossings can still connect at ground level. Driving is allowed in both directions. Building heights, unmapped frontages, monuments and the distant skyline are artistic approximations. The playable road network is clipped to the Algeciras municipal boundary. There is no live traffic or navigation service.

## Tunnels and bridges

Use the Acceso Norte, Avenida Agua Marina, Puente de La Juliana and Nudo Sur stops to try the new roads. The game follows 13 tunnel and underpass alignments and 13 elevated routes, counting parallel carriageways separately and joining consecutive spans. In the Nudo Sur, take the right fork for the N-350 towards the port. Driving, walking and the camera follow the selected road level.

The transport.js data uses the same OpenStreetMap extract and ODbL licence as city.js. The N-357 uses one bidirectional bore based on the [Ministry of Transport project description](https://cdn.transportes.gob.es/portal-web-transportes/ministerio/participacion-publica/no-normativo/carreteras/41-CA-4220/Anexo_41-CA-4220_Resolucion_DGC_Apr.Prov.PC_vi.pdf#page=3). Widths, vertical profiles, ramp lengths, signs and barriers are estimates fitted to the game terrain. Some short approaches are steeper than their real equivalents. In 3D, roadside barriers are generated from carriageway spacing, bends, slopes and junctions on the A-7, N-340, N-357 and southern N-350.

## Buildings

### Núcleo 4 and Calle de la Trucha

In 3D, open **M** and select **Núcleo 4 · Trucha**. Press **K** to raise the gate and drive forward slowly. Stop under the porch, press **F** to get out, walk towards the wooden door and press **K** to enter. Walk up the staircase on the right. Return to the front door and press **K** to go outside. The white frontage, tree and sign follow the player's description. The furnished interior is fictional. The beige house opposite uses the Catastro outline and a [Street View reference](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.1075194,-5.4417938&heading=107&pitch=0&fov=75).

**Estanco** and **Don Caramelo** are fictional game locations marked in gold on the minimap. Approach a counter on foot, press **K** and stay there for three seconds. Move away or press **K** again to cancel. A completed robbery or firing a weapon brings police. Patrols follow the player's trail. Get over 90 m away for seven seconds to keep the loot. Staying within five metres on foot or at low speed for three seconds forfeits it. Money lasts until reload. Shops reopen after 90 seconds of play.

Run `python tools/check_action.py` after `npm run build` with Playwright and local Chrome to test this route.

The author and owner of the source building information is the Dirección General del Catastro (Ministerio de Hacienda), [INSPIRE Buildings, municipality 11004](https://www.catastro.hacienda.gob.es/webinspire/). The [Cádiz feed](https://www.catastro.hacienda.gob.es/INSPIRE/buildings/11/ES.SDGC.bu.atom_11.xml) lists the Algeciras archive. The included adaptation uses 23,743 simplified volumes from building parts. Heights are estimated from above-ground storeys. Small parts are merged and footprints are trimmed around roads. The procedural windows, businesses and balconies are illustrative. No source owner or resident details are used.

Custom models draw on [the municipal description of Mercado Ingeniero Torroja](https://www.algeciras.es/es/detalle-de-noticia/Correos-ha-presentado-en-el-Ayuntamiento-el-sello-dedicado-al-Mercado-Ingeniero-Torroja-de-Algeciras/), [the Andalusian heritage description of La Palma](https://www.juntadeandalucia.es/boja/2018/150/48), [the Europa chapel](https://guiadecadiz.com/sites/default/files/cultura/Campo_de_Gibraltar/Algeciras/CAPILLA_SANTUARIO_NUESTRA_SEORA_DE_EUROPA/santuario-europa.jpg) and [the Teatro Florida facade](https://www.algeciras.es/export/sites/algeciras/.galleries/noticias/teatro-florida.jpg-1.jpg). The building shapes, colours and details are stylized.

## Geography and credits

The included city.js database is adapted from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Geofabrik Andalucía](https://download.geofabrik.de/europe/spain/andalucia.html) and is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It contains roads, buildings, land cover and the coastline in a local metre grid centered on 36.13° N, 5.44° W. East is positive X and south is positive Z.

Landmark references include the city's [sights](https://www.algeciras.es/es/ciudad/interesante/) and [beaches](https://www.algeciras.es/es/ciudad/naturaleza-y-playas/) guides and the Andalusian ports authority's [Punta Carnero lighthouse](https://www.puertosdeandalucia.es/la-agencia/calidad-y-medio-ambiente/arquitectura-y-patrimonio/faro-de-punta-carnero) description.

Three.js r160 is distributed under the MIT license in THREE-LICENSE.txt. Barlow and Barlow Condensed are distributed under the SIL Open Font License in OFL.txt.

## Terrain and visual references

The offline height field is derived from the [Instituto Geográfico Nacional digital terrain service](https://www.ign.es/web/ign/portal/ide-area-nodo-ide-ign) (MDT © IGN, Spain, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), combined with the OSM road and coast data credited above. The combined database is distributed under ODbL. The source tiles are decoded as Terrain-RGB, resampled to a local 6 m grid and smoothed along the road network. The nearby terrain tiles use the same height triangles for rendering and driving. The quay along Juan Pérez Arriete is levelled and cut at its retaining wall to preserve the narrow cycleway and promenade.

The local colour reference is adapted from [Ortofotos PNOA Máxima Actualidad](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad), © Instituto Geográfico Nacional (IGN), Spain, under the [CNIG data licence](https://www.ign.es/resources/licencia/Condiciones_licenciaUso_IGN.pdf) compatible with CC BY 4.0. It is resampled and compressed for the offline terrain. It does not determine road elevations.

The non-playable scenery across the bay and the Strait uses [Copernicus GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM), [SRTM via Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) ([source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)) and the IGN grid above. The crest on the eastern shore is scaled to its [published highest point](https://www.visitgibraltar.gi/general-info). The scenery is simplified to two levels of detail. Only Algeciras has playable terrain.

Copernicus attribution for the modified surface, produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

The street display shows metres above sea level and an approximate longitudinal grade over 14 m. A positive percentage means uphill in the direction the car faces. Elevation affects acceleration, body attitude and the chase camera. Exact road engineering profiles, cliff edges and elevations under buildings may differ from reality.

Palette and avenue references include [a Street View capture published by 20minutos](https://imagenes.20minutos.es/files/image_1920_1080/uploads/imagenes/2023/05/27/av-virgen-del-carmen-1.png), [another published by La Voz del Sur](https://www.lavozdelsur.es/actualidad/sociedad/tragedia-en-algeciras-muere-caer-por-hueco-ascensor_296214_102.html) and [local photography of Avenida Virgen del Carmen](https://www.horasur.com/media/horasur/images/2021/12/30/2021123021222989764.jpg). No Google image files are used by the game.

## Avenida Juan Pérez Arriete

The starting section uses the [municipal photo of the median](https://www.algeciras.es/es/detalle-de-noticia/El-Ayuntamiento-renovara-los-maceteros-de-la-avenida-Juan-Perez-Arriete/), [a view of the shopping centre](https://www.verpueblos.com/andalucia/cadiz/algeciras/foto/1690531/) and [photography of Los Ladrillos](https://www.europasur.es/algeciras/Algeciras-Puerto-proyectan-zona-nautica-playa-Ladrillos_0_1338466478.html) as visual references. The facade, advertising, parking layout, hedge and median are artistic interpretations. Road wear, arrows, signs and parking models are illustrative and do not describe current traffic rules.

The January 2025 Street View reference supplied for El Corte Inglés informed the display windows, taxi rank and clear pavement. The terrace and signs also draw on [the view across the water](https://www.europasur.es/algeciras/corte-ingles-cancer-mama_0_1508849720.html). The frontage has no parking bays or parked vehicle collisions.

The [cycleway and balustrade](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13951,-5.44732&heading=76&pitch=0&fov=90), [northbound lanes](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13941,-5.44732&heading=8&pitch=0&fov=90), [ramp](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.14064,-5.44722&heading=351&pitch=0&fov=90) and [approach to the shops](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13856,-5.44742&heading=336&pitch=0&fov=90) were checked separately. Quay alignments come from OSM. The gantry layout draws on [APM Terminals Algeciras](https://akamai.apmterminals.com/es/algeciras/about/our-terminal) and the [port authority terminal description](https://www.apba.es/uploads/files/informe-impacto-economico/Informe%20Impacto%20Economico%20%28para%20web%29.pdf#page=7). Ships, cargo and machinery are scenery. Their positions do not track real movements.

## Virgen del Carmen and Llano Amarillo

The brick loggias and corner windows of [Mare Nostrum](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13589,-5.44588&heading=255&pitch=21&fov=90), the [blue balcony block](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13441,-5.44555&heading=266&pitch=18&fov=90), the [north entrance](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13919,-5.44742&heading=281&pitch=6&fov=90) and the [Calle Estadio end](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13857,-5.44748&heading=275&pitch=7&fov=90) were modelled separately using Street View for visual reference. The glass, stone, brick, blinds, shop displays and signs are generated locally. Business names and advertising are illustrative.

The median uses [photographs of the avenue](https://www.horasur.com/articulo/algeciras/sencillo-acto-quedan-inauguradas-nuevas-medianas-avenida-virgen-carmen/20190829185221041443.html). The promenade references [the northern section](https://www.europasur.es/algeciras/remodelacion-zona-norte-llano-amarillo-inaugura-lunes_0_2002512798.html) and [UCA-SEA](https://www.metalocus.es/es/noticias/primera-fase-del-conjunto-edificatorio-de-llano-amarillo-centro-de-innovacion-uca-sea-por-estudio-carbajal). Layouts are approximate. The promenade is shifted about 10 metres inland to follow the edge of the height field. Use the Virgen del Carmen and Llano Amarillo map stops to visit.

The port's central access, the squares beside it, the Llano, the trees of Parque Pepe Gázquez and the roundabouts were measured on the PNOA orthophoto and OpenStreetMap. The access also follows the [builder's description](https://www.vias.es/es/noticias/puerto-algeciras). The Harbour Master's tower follows the section published in [Arquitectura 314](https://www.coam.org/media/Default%20Files/fundacion/biblioteca/revista-arquitectura-100/1993-2000/docs/revista-articulos/revista-arquitectura-1998-n314-pag34-39.pdf). Tree species, heights, fence pattern and lettering are approximate.

The street and park trees of `arboledas.js` were measured on the PNOA orthophoto and the [PNOA-LiDAR map](https://pnoa.ign.es/pnoa-lidar) (© Instituto Geográfico Nacional, CC BY 4.0). The buildings of `buildingsmore.js` come from the [INSPIRE buildings of the Catastro](https://www.catastro.hacienda.gob.es/webinspire/) and OpenStreetMap, or were drawn over the orthophoto. Villa Smith follows the orthophoto in plan only; its fronts are an interpretation. The roof colours of `roofs.js` were measured on the same orthophoto.

The colours, grilles, eaves and plinths of `colores.js` follow what is usual in each neighbourhood in Google Street View: [Sierra Morena](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13719,-5.45009&heading=158), [Barbate](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.118077,-5.454375&heading=262), [Murcia](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.130809,-5.456387&heading=338), [Hernando de Soto](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.117583,-5.446399&heading=217), [Nazaret](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.142359,-5.454860&heading=20), [Maestro Luis Cano Toba](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.111489,-5.458680&heading=330), [El Cobre](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.116248,-5.469502&heading=230), [Avenida del Hospital](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.111634,-5.439965&heading=167), [Avenida de España](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.147603,-5.451655&heading=3), [Cabo Ventós](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.159280,-5.446546&heading=99). No image is included, and no house is a copy of a real one.

The northern quarters were then reviewed whole, at some 250 points, for the estates of `coloresnorte.js`: [Hamudies](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.137183,-5.451878), [Pedro Ponce](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.136580,-5.451456), [Avenida de España](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.144069,-5.450332), [Avenida de Venecia](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.145322,-5.452457), [Maestro Millán Picazo](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.140599,-5.450288), [Amanecer](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.141987,-5.458463), [Montepalomas](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.144962,-5.464880), [El Anteojo](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.144060,-5.463913), [Lomas de San Bernabé](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.139824,-5.466915), [Avenida de Italia](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.149018,-5.451122), [Avenida de Francia](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.148116,-5.453569), [Avenida de Luxemburgo](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.147837,-5.451278), [Los Arbolitos](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.150604,-5.453046), [Huerta de las Pilas](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.153452,-5.469351), [La Palmera](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.152199,-5.458563), [Doctor Power](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.148297,-5.459130), [Amapola](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.147107,-5.462300), [Vista Mar](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.146196,-5.462845), [Cabo Finisterre](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.160699,-5.443281), [Cabo de Rocas](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.164214,-5.445772), [El Reyezuelo](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.162267,-5.451122), [El Buitre](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.162790,-5.451167). Google Maps gave the position of the Parroquia de San José and confirmed those of IES Levante and CEIP Juan Sebastián Elcano. Only the colours and layout shared by an estate were taken; which block or house gets each one is drawn by lot, and no image is included.

The two standing stretches of the aqueduct in `acueducto.js` follow [Acueducto de Algeciras](https://es.wikipedia.org/wiki/Acueducto_de_Algeciras) for dates, materials and height, OpenStreetMap ([way 277031385](https://www.openstreetmap.org/way/277031385), [node 4585956888](https://www.openstreetmap.org/node/4585956888)) for the line, and Street View for the look: [El Cobre](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.11788,-5.47333&heading=90), [Calle Vicente de Paul](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.12968,-5.45691&heading=140) and [Avenida Agua Marina](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.12914,-5.45673&heading=0). Spans, pier widths and the number of arches are approximate. The garden walls and poles of `tapias.js` and the southern palettes were checked at nine points in each quarter, among them [Calle Trucha](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.10577,-5.44194&heading=4), [Calle Rosa de los Vientos](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.11529,-5.43791&heading=284), [Calle Corbeta](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.10550,-5.43794&heading=315), [Calle Microscopio](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.09653,-5.45445&heading=233), [Calle Torre de San García](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.10739,-5.44987&heading=127), [Calle Guetaria](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.12057,-5.44609&heading=52), [Calle Padre Jorge](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.11590,-5.47225&heading=300), [Calle Zafiro](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.12895,-5.46160&heading=102), [Calle Andalucía](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.12122,-5.45805&heading=117), [Calle los Albañiles](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.11255,-5.45853&heading=110). Which plot has which wall or colour is drawn by lot; no real house is copied and no image is included.

The central route was reviewed in Google Street View at [El Corte Inglés](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13924,-5.44738&heading=248&pitch=6&fov=90), [Glorieta Ave María](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13766,-5.44738&heading=300&pitch=0&fov=90), [the waterfront cycle track](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13734,-5.44664&heading=340&pitch=0&fov=90), [the roundabout on Virgen del Carmen](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13418,-5.44553&heading=346&pitch=0&fov=90) and [the angled parking by the Llano](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.13319,-5.44560&heading=5&pitch=0&fov=90). The game contains original geometry and artwork. No panorama files or Google Maps services are used at runtime.

The [approach to the flag](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.1340557,-5.4455139&heading=348&pitch=0&fov=90), [Mare Nostrum frontage](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.1361657,-5.4459195&heading=309&pitch=0&fov=90), [median gardens and bays](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.1357245,-5.4457711&heading=345&pitch=0&fov=90) and [curve towards the fountain](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.1367844,-5.4462569&heading=315&pitch=0&fov=90) informed the layout of the northern carriageways. The cars are illustrative. No live parking availability is represented.

The urban.js supplement is derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It adds lane and junction information, paths, crossings, traffic signals, trees, bus stops and street furniture. The renderer fits these features to the widened roads. Missing attributes fall back to estimated lane layouts.

## Photographic materials

The offline pack uses [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Rectangular Paving](https://polyhaven.com/a/rectangular_paving) and [Kloofendal 48d Partly Cloudy PureSky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) from Poly Haven under CC0. These provide surface detail and lighting references. The sky photograph is generic. The promenade also draws on [municipal photography of Juan Perez Arriete](https://www.algeciras.es/es/detalle-de-noticia/El-Ayuntamiento-renovara-los-maceteros-de-la-avenida-Juan-Perez-Arriete/).

Facade materials include [White Stucco](https://polyhaven.com/a/white_stucco) and [Red Bricks 04](https://polyhaven.com/a/red_bricks_04) from Poly Haven under CC0. They are composited into a shared texture atlas at startup. The balcony depths, awnings and roller shutters draw on [Avenida Virgen del Carmen 75](https://www.idealista.com/maps/algeciras-cadiz/avenida-virgen-del-carmen/75/) and [street-level photography of the avenue](https://www.locales.es/algeciras/venta/local73031). These reference photos are not bundled. Shop names and interiors are fictional.

Gunshots are made from [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney (CC0), with `tools/gunshots.py`.

Vegetation uses leaf colour and opacity sheets from [Island Tree 01](https://polyhaven.com/a/island_tree_01) and [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree), [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark), [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) and [Grass Ground](https://polyhaven.com/a/grass_ground) from Poly Haven under CC0. Branches, fronds, shrubs and grass tufts use seeded procedural geometry and cutout textures. Their placement and species are illustrative. Visual references include [Parque Maria Cristina](https://www.europasur.es/algeciras/Ayuntamiento-parque-Maria-Cristina-inundacion-borrasca-Nelson-video_0_1889811145.html).

Run `python tools/textures.py` with requests installed to rebuild surfaces.js, masonry.js, leaves.js and flora.js from the Poly Haven API. The game loads the bundled images locally and needs no API access.

## Development

Install [Node.js](https://nodejs.org/) 20 or later and run `npm install` once.

- `npm run dev` starts a local server with hot reload at http://localhost:5173/.
- `npm run build` writes the site to `dist/`, including the portable `dist/Algeciras Drive.html`.
- `npm run preview` serves the finished build.
- `npm run deploy` builds and publishes `dist/` to the `gh-pages` branch.

### Layout

- `index.html`: page, HUD, menus and styles. Vite uses it as the entry point.
- `src/main.js`: entry module. `src/loading.js` runs the loading screen and `src/boot.js` loads the game in stages.
- `src/groups/`: load groups. Each one imports its modules in execution order. The three 3D groups (`assets3d`, `world3d`, `landmarks3d`) load only when 3D is used.
- `src/core/`: terrain, street index, collisions, graphics settings and multi-level roads.
- `src/scene/`: 3D renderer, sky, light, textures, vegetation, buildings, facades, streets and the waterfront.
- `src/districts/`: hand-modelled neighbourhoods and landmarks.
- `src/roads/`: guardrails, signs, roundabouts and road structures.
- `src/vehicle/`: the coupe, the dashboard, the driver figure and the engine and gearbox.
- `src/play/`: the game loop, controls, the HUD, the map, walking and flight.
- `src/data/`: generated data modules. Do not edit them by hand. The scripts in `tools/` rebuild them.
- `public/`: fonts and loading-screen media, copied as they are.
- `tools/`: Python data pipeline, Playwright tests and the portable-file builder (`portable.mjs`).

Modules import what they use from modules that load earlier. A reference to a module that loads later goes through the shared registry in `src/core/hub.js` (for example `hub.renderer`). Writes to another module's variables also go through it (`hub.flat = true`). Every module registers its top-level bindings there. With `?debug` in the URL, and always in `npm run dev`, they are also exposed as globals for the console and the tests.

The Python tools run from any folder. To regenerate city.js on Windows, install Python packages osmium, shapely, requests and pyproj, download the Andalucía PBF from Geofabrik as %TEMP%\andalucia.osm.pbf, then run `python tools/extract.py` followed by `python tools/build.py`. The build runs cadastre.py and boundary.py automatically. To refresh building data alone, run `python tools/cadastre.py` after clearing the cached algeciras-bu.zip in the temporary directory. The perimeter is [OSM relation 342446](https://www.openstreetmap.org/relation/342446). Different OSM snapshots may change road geometry or require adjusting handcrafted scenery.

The rest of the bay (bay.js, relief.js and aerial.js) is built by `python tools/bay.py FOLDER` from [Overture Maps](https://overturemaps.org) themes: OpenStreetMap contributors (ODbL), IGN and open building footprints from Google and Microsoft. Its relief is IGN MDT (CC BY 4.0), with [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) for Gibraltar, and its colour is PNOA (IGN, CC BY 4.0). The header of the script has the download commands. The game loads relief.js; heights.js is only its input for Algeciras.

Tangier (tanger.js, relief2.js and aerial2.js) is built by `python tools/tanger.py FOLDER` from Overture Maps themes (OpenStreetMap contributors and Microsoft ML Buildings, ODbL), [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) and [Sentinel-2 cloudless 2016](https://s2maps.eu) by EOX IT Services GmbH (CC BY 4.0, contains modified Copernicus Sentinel data 2016 and 2017). The city keeps its streets and relief, but the game moves it closer: its Strait is narrower than the real one. Building heights are estimates, and most houses of the medina are generated between its mapped alleys.

To regenerate heights.js from city.js, install numpy, Pillow, requests and scipy and run `python tools/terrain.py`. This downloads 63 IGN elevation tiles once and caches them under the system temporary directory. The compressed grid is bundled with the game.

Run `python tools/urban.py` with the same PBF and raw.json after building city.js to refresh urban.js. The script checks geometries against the local roads before overwriting the supplement.

Lanes, widths and speed limits (src/roads/lanedata.js) come from OpenStreetMap (ODbL) and measures on the PNOA orthophoto (IGN, CC BY 4.0). Run `python tools/lanes.py osm WORK`, then `photo WORK` and `build WORK`, with any folder outside the project as WORK.

Run `python tools/transport.py` with city.js, raw.json and Shapely 2 to regenerate transport.js. The route indices, fork and approaches refer to the current snapshot. Check their joins before using a new extract.

Run `python tools/landform.py` after terrain.py to regenerate landform.js. It downloads two elevation cells, the SRTM tile and the local PNOA colour tiles once to the system temporary directory. The build uses only the generated files.

The tests need Python, Playwright and Google Chrome. Run `npm run build`, then `python tools/smoke.py` for a driving, fast travel and graphics smoke test. It serves `dist/` on a local port. Use `--standalone` to test a copy of the portable file in an empty temporary directory, with Chrome offline and a check for external requests. The printed frame rate is a short local sample while driving along the waterfront. Run `python tools/benchmark.py` for several repeated camera paths in both graphics modes. Use `--short` for a quicker three-route comparison or `--standalone` for the portable file. These samples include scenery streaming and shader work and vary by computer and browser.

## Credits

The spoken lines are synthesised with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0) by `tools/voices.py`. The voices are invented from descriptions and belong to nobody. To use a real recording, save it over the file of the same name in `public/voces` (the script is in `docs/GUION.md`).

The street cars, their liveries and the people inside are built in code (`src/scene/carbodies.js`, `liveries.js`, `crew.js`). Each spawn puts you in a random everyday model and paint. On foot, F or Enter next to a street car puts you at the wheel of that model and leaves your previous car parked there.

The boats, the aeroplane, the helicopters, the armoured 4x4 and the tank are modelled in `src/scene/craftbodies.js` and `src/scene/aircraft.js`.

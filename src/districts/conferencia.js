import { register } from '../core/hub.js';
import { cos, sin } from '../core/network.js';
import { along, bushAt, fence, floorOf, keep, palmAt, track, treeAt } from './surkit.js';
import { solidCircle } from '../core/roam.js';
import { add, cylinder } from '../scene/world.js';
import { blockedAt } from '../scene/vegetation.js';
import { luck, roadGap, tree } from './campo.js';
register({ get conferencia() { return conferencia } });

// The loops of the N-350 beside the marina, calle Marina del Carmen, and the
// walls of paseo de la Conferencia, calle Carteya and the lanes of the Villa
// Vieja. Outlines: PNOA orthophoto (IGN, CC BY 4.0) and OpenStreetMap (ODbL).
// Colours and materials: by eye from Google Street View (2024 to 2026).
// Heights, bushes and the kind of each tree are approximate.
const STEEL = 0x9aa09f;
const RAIL = { h: 0, rails: [[.72, .3]], rail: 0xb3b8b6, post: [STEEL, 1, .1], step: 3.6 };

function bollard(x, z) { if (blockedAt(x, z, .2) || roadGap(x, z) < .3) return; solidCircle(x, z, .09); add(x, z, () => cylinder(x, z, 0, .07, .95, 0x4a5257, 5)) }

// ------------------------------------------------------------- the west loop
// A lawn cut in four by low hedges, in a frame of grass, with a few palms.
const OVAL = [-324, 962, -309, 964, -302, 973, -299, 990, -299, 1010, -300, 1034, -303, 1045, -312, 1052, -322, 1052, -330, 1044, -335, 1028, -336, 1005, -334, 984, -330, 970];
floorOf(OVAL, 'lawn', { order: 7.1 }); keep(OVAL);
for (const [x, z, X, Z] of [[-325, 986, -313, 1002], [-326, 1004, -314, 1018], [-326, 1021, -314, 1036]]) fence([x, z, X, z, X, Z, x, Z, x, z], { hedge: [.55, .3], stop: false, step: 4 });
for (const [x, z] of [[-306, 976], [-307, 1008], [-306, 1034], [-315, 1046], [-318, 970]]) palmAt(x, z, 6 + 2 * luck(x, z));

// The bed of roses between the ramps: stone chips, gravel paths, small shrubs.
const ROSES = [-325, 1066, -312, 1072, -302, 1067, -304, 1098, -312, 1100];
floorOf(ROSES, 'gravel', { order: 7.1, edge: '#7c8a4e', wide: 1.4 }); keep(ROSES);
for (const [x, z] of [[-319, 1072], [-313, 1077], [-307, 1072], [-316, 1080], [-309, 1081], [-314, 1086], [-307, 1088], [-311, 1093], [-306, 1094]]) for (let i = 0; i < 4; i++) bushAt(x + 1.6 * cos(i * 1.7), z + 1.4 * sin(i * 1.7), .45, .6);
for (const [x, z, r] of [[-317, 1112, 5.4], [-311, 1118, 5], [-321, 1119, 4.4], [-313, 1108, 4]]) treeAt(x, z, r, 9, 0, .85);

// ------------------------------------------------------------- the east loop
// Bare earth with curved beds of oleander, grey for most of the year.
const FAN = [-272, 962, -252, 958, -240, 968, -234, 990, -232, 1020, -233, 1050, -238, 1075, -247, 1094, -262, 1108, -272, 1102, -277, 1080, -277, 1020, -274, 980];
floorOf(FAN, 'earth', { order: 7.1 }); keep(FAN);
const BEDS = [[-271, 992, -258, 993, -244, 1000], [-272, 1022, -254, 1026, -238, 1031], [-273, 1050, -256, 1056, -238, 1066], [-274, 1078, -262, 1086, -250, 1096], [-272, 1100, -264, 1106]];
for (const bed of BEDS) for (const o of [-1.2, 1.2]) for (const [x, z] of along(bed, 2.3, .6, o)) bushAt(x, z, .9 + .5 * luck(x, z), 1 + .7 * luck(z, x));
for (const [x, z] of [[-268, 970], [-255, 988], [-268, 1012]]) palmAt(x, z, 5.5 + 2 * luck(x, z));
// The triangle of turf and the long earth island to the south.
const TURF = [-292, 1128, -277, 1131, -268, 1134, -278, 1150, -291, 1170, -297, 1184, -299, 1160, -296, 1138];
floorOf(TURF, 'turf', { order: 7.1 }); keep(TURF);
for (const [x, z] of along([-286, 1186, -279, 1206, -268, 1226, -272, 1240, -284, 1226, -288, 1204], 2.6, .5)) bushAt(x, z, .9 + .5 * luck(x, z), 1 + .6 * luck(z, x));
for (const [x, z] of along([-258, 1150, -250, 1166, -246, 1184], 2.6, .5)) bushAt(x, z, .8 + .5 * luck(x, z), .9);

// ----------------------------------------------------- calle Marina del Carmen
// Earth between the ramp and the street, behind its guard rail; the slope of
// the park rises on the other side over a kerb of yellow and blocks.
const STRIP = [-274, 782, -282, 800, -290, 830, -303, 872, -316, 910, -322, 936, -292, 940, -286, 918, -278, 850, -272, 800];
floorOf(STRIP, 'dry', { order: 7 }); keep(STRIP);
fence([-277, 792, -284, 818, -297, 860, -309, 898, -319, 930], RAIL);

// The scrub of the hill between the railway and the ramps.
floorOf([-478, 952, -352, 953, -350, 985, -351, 1062, -347, 1096, -400, 1088, -452, 1080, -480, 1030], 'dry', { order: 4.7 });
floorOf([-340, 880, -318, 898, -326, 925, -352, 934, -470, 928, -480, 880], 'dry', { order: 4.7 });
for (let i = 0; i < 70; i++) { const x = -472 + 118 * luck(i, 4.1), z = 958 + 116 * luck(8.3, i); if (i % 4) bushAt(x, z, 1 + 1.6 * luck(x, z), 1.1 + 1.7 * luck(z, x)); else treeAt(x, z, 2.2 + 1.6 * luck(x, z), 3.6 + 2 * luck(z, x), 0, .8) }

// ---------------------------------------------------- paseo de la Conferencia
// To the south, grey blocks under rusty wire with creepers over them; to the
// north, the low wall of limed stone round the gardens, with green wire.
fence([-353, 865.6, -365, 867.4, -400, 869, -440, 870.6, -469, 872], { h: .95, t: .24, k: 0xd2cdc2, skin: 'block', wire: 'chain', mesh: 1.3, post: [0x8f8a7c, 1, .16], step: 3 });
fence([-469, 872, -480, 871.2, -490, 869.4, -513, 862.8, -540, 850.4, -556, 841.6], { h: 1, t: .26, k: 0xbfae92, bars: [1.1, 0x5f5a50, .17], pier: [3, .34, 1.15, 0xc9b99c], step: 2.8 });
fence([-560, 820.4, -538, 832.6, -508, 845.6, -487, 852, -469, 854.6, -430, 853, -392, 851.4, -365, 850.2], { h: 1.05, t: .4, k: 0xffffff, skin: 'limed', gates: [[-476, 853.6, 1.3, 'sheet', 0x3f8f7c, 2.1]], mesh: 1.2, post: [0x2c6a4b, 1, .06], step: 3 });
for (const [x, z] of along([-556, 820.6, -536, 831, -506, 843.4, -486, 849.6, -469, 852, -430, 850.4], 3.1, 1)) if (luck(x, z) < .8) bushAt(x, z - 1, 1.3 + .6 * luck(z, x), 2.2 + luck(x, z));
// Ivy that has climbed the wire here and there.
for (const [x, z] of along([-365, 868.2, -440, 871.4, -469, 872.8, -490, 870.2, -513, 863.6], 3.4, 1)) if (luck(x, z) < .5) bushAt(x, z + .6, 1.1 + .5 * luck(z, x), 2 + .6 * luck(x, z));

// ------------------------------------------------------------ calle San Nicolás
// The ochre garden wall of the school, rounded on top.
fence([-498.6, 526.4, -492.4, 525.4, -484, 523.4, -470, 517.6], { h: 2.1, t: .3, k: 0xd79a2c, cap: [0xc98a22, .05, .12], smooth: 4 });
// The brown railing of the empty plot across the street.
fence([-389.4, 498, -405, 504.4, -421, 510.8], { h: .3, t: .24, k: 0xb8ab92, bars: [1.5, 0x6e4034, .16], post: [0x6e4034, 1, .06], step: 2.6 });

// --------------------------------------------------- calle Emilio Burgos
// The white wall under its creepers, from the corner down to the villa.
fence([-368, 489.4, -357, 486, -346.6, 482.4, -332, 514.6, -318.4, 545], { h: 2.5, t: .3, k: 0xf1eee6, base: [.4, 0xcfc9bb], step: 3.4, smooth: 4 });
for (const [x, z] of along([-347.4, 486, -333.4, 516, -320, 545], 3.1, 2)) if (luck(x, z) < .75) bushAt(x - 1, z + .5, 1.2 + .6 * luck(z, x), 3 + luck(x, z));

// ------------------------------------- calle Aníbal and Alexander Henderson
// Rubble and flaking render, wire on top: the oldest wall of the street.
fence([-670.6, 607.4, -682, 624, -692.6, 640], { h: 3, t: .4, k: 0xe6d6bc, skin: 'rubble', mesh: .8, post: [0x7d8280, 1, .06], step: 3, smooth: 4 });
// Bollards along the pavement of the car park.
for (const [x, z] of along([-572, 451, -628.6, 540.6], 2.6, 1, 0)) bollard(x, z);
fence([-637, 675, -641, 688, -646.4, 704.6], { h: .9, t: .3, k: 0xf0e2cc, skin: 'rubble', bars: [.9, 0x8f3f3a, .16], step: 2.6 });
// The rubble wall under the hotel, on the uphill side of the promenade.
fence([-299.7, 684.2, -315.8, 715.7, -331.5, 766.6, -343.8, 812.2, -343.4, 824], { h: 2.5, t: .45, k: 0xe2d4b8, skin: 'rubble', cap: [0xa39376, .03, .12], step: 4, smooth: 4 });
for (const [x, z] of along([-317.4, 716, -333.4, 767], 4.2, 2)) bushAt(x - 1.4, z, 1.3 + .7 * luck(x, z), 3.4 + luck(z, x));
// Bougainvillea over the wall at the bend.
for (const [x, z] of along([-343, 838.4, -352.6, 845.4, -364, 849.4], 2.2, 1)) bushAt(x, z, 1.5, 2.7 + .5 * luck(x, z));
// The gravel verge below the hill, with old palms where the garden begins.
floorOf([-349.5, 985, -350, 1018, -349, 1040, -345.6, 1060, -331, 1120, -339, 1122, -356, 1062, -360, 1018, -357, 984], 'gravel', { order: 7 });
for (const [x, z] of [[-363, 1012], [-366, 1019], [-361, 1026], [-368, 1034], [-364, 1046], [-371, 1052]]) palmAt(x, z, 9 + 3 * luck(x, z));

// ----------------------------------------------- the N-350 towards the marina
// Green cycle track and red slabs behind a black railing of crossed bars.
const TRACK = [-296, 1262, -294, 1222, -291.6, 1208, -287, 1191, -281.6, 1179];
track(TRACK, 2.2, '#7f9a7c', { order: 7.4 }); track(along(TRACK, 6, 0, 2.6).flatMap(q => [q[0], q[1]]), 2.6, '#b08a78', { order: 7.4 });
fence(along(TRACK, 6, 0, -1.6).flatMap(q => [q[0], q[1]]), { h: 0, rails: [[.95, .05], [.2, .05]], rail: 0x2c3230, bars: [.95, 0x2c3230, .62], post: [0x2c3230, 1, .06], step: 2 });

// The row of laurels in front of the blocks, trunks limed to the height of a man.
for (const [x, z] of along([-588, 809.6, -600, 803.6, -657.4, 775], 6.4, 2)) treeAt(x, z, 2.7, 7.2, 1, .82);

// -------------------------------------------------- Pescadores, the football ground
// Bare brick between concrete posts under tall wire, along the lane behind it.
fence([-460.6, 1321, -441, 1310, -423.6, 1300.4], { h: 2, t: .16, k: 0xffffff, skin: 'brick', mesh: 2.4, post: [0x9a958a, 1, .14], step: 3.2, smooth: 4 });
// The bank of rubble below calle Pescadores, white parapet on top.
fence([-456.4, 1100.6, -434.8, 1127], { h: 1.7, t: .5, k: 0xf4e8d2, skin: 'rubble', cap: [0xf0eee6, 0, .8], step: 3 });
fence([-431.6, 1131, -416.6, 1149], { h: 1.7, t: .5, k: 0xf4e8d2, skin: 'rubble', cap: [0xf0eee6, 0, .8], step: 3 });
for (const [x, z, h] of [[-442.6, 1138, 9], [-452.4, 1149.4, 8], [-437, 1132, 7.4]]) if (!blockedAt(x, z, .4)) tree(x, z, 'pine', (h - 6) / 3.4);
// Courts of calle Alfonso Fernández Torres: turquoise wall and wire.
fence([-590.6, 1175, -576, 1194, -562, 1212.6], { h: 2, t: .24, k: 0x35aeca, wire: 'chain', mesh: 1.4, post: [0x9aa09f, 1, .07], step: 3, smooth: 4 });
// The long wall of cream block round the field of calle Reyes Católicos.
fence([-680.6, 975, -676, 1020, -671, 1050, -663.6, 1096, -655.4, 1146], { h: 1.75, t: .22, k: 0xf6e8d0, skin: 'block', cap: [0xc4b9a4, .02, .06], step: 4, smooth: 3 });
// Parque del Chumbo: a triangle of grass with a few bitter oranges.
floorOf([-750, 818, -738.4, 811, -727.6, 807.4, -734.6, 837.6], 'lawn', { order: 7.1, edge: '#b9b09c' });
for (const [x, z] of [[-744.6, 817.4], [-737, 813.4], [-731.6, 812], [-733, 822.6], [-739.6, 823], [-736, 831.4]]) if (!blockedAt(x, z, .4)) tree(x, z, 'orange', luck(x, z));

const conferencia = { OVAL, FAN };
export { conferencia };

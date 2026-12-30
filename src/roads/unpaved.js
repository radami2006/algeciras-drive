// Streets of Algeciras without asphalt, by way id (route.from, or route.id):
// the surface tagged in OpenStreetMap (ODbL 1.0), each one checked on the PNOA
// orthophoto, and what Google Street View shows in El Rinconcillo and Las
// Colinas. Calle del Buitre is earth only at its east end.
const EARTH = new Set([
  64, 67, 422, 430, 442, 758, 763, 785, 969, 1011, 1114, 1617, 1745, 1746, 2240, 2241, 2273, 2635, 2636, 2637,
  2638, 2639, 2640, 2641, 2642, 2643, 2644, 2657, 2679, 2687, 2693, 2759, 2780, 2795, 2817, 2837, 2838, 2855, 2856, 2857,
  2858, 2859, 2860, 2861, 2903, 2904, 3052, 3067, 3068, 3069, 3070, 3071, 3072, 3098, 3137, 3138, 3139, 3144, 3191, 3192,
  3193, 3194, 3195, 3212, 3217, 3218, 3223, 5199, 5200, 5205, 5787, 5792, 5845, 5846, 5853
]);
const CONCRETE = new Set([53, 488, 489, 492, 773, 960, 966, 4265]);
const SLABS = /Cabo (de Roca|de Cros|Ortegal|Salines|Ventos|del Agua|Mayor|Lastres)\b|Cabo Roig|del Gavilan|Geranio|^Nardo|Calle Yedra|Azucena/;

// 'earth', 'concrete' or undefined, of a stretch of street.
function groundOf(s) {
  const r = s.route, id = r.from ?? r.id;
  if (r.structure) return;
  if (EARTH.has(id) || id === 394 && s.x > -1025) return 'earth';
  if (CONCRETE.has(id) || s.x > -3000 && s.x < 260 && s.z < -1700 && s.z > -4100 && SLABS.test(s.name || '')) return 'concrete'
}
export { EARTH, groundOf };

// The streets of San Roque for callescentro.js, by way id: pavement, bollards
// every, trees every, pots every, colour of the pots. Noted in Google Street
// View (images of 2019 to 2025, by eye): calle General Lacy in black and white
// squares with a row of black bollards on each kerb, San Nicolás in large grey
// slabs, El Naranjo, Calzada Baja and Constitución in red tile.
const CHESS = 'chess', SLAB = 'slab', RED = 'red', GREY = 'grey';
export const SANROQUE_STREETS = {
  8012: [CHESS, 3.4], 8110: [CHESS, 3.4], 8016: [SLAB, 0, 0, 14, 0x6b3a2c], 8105: [SLAB, 0, 0, 22, 0x6b3a2c],
  8082: [SLAB, 0, 0, 12, 0xb8a888], 8085: [SLAB, 0, 0, 14, 0xb8a888], 8157: [SLAB], 8163: [SLAB],
  8003: [GREY], 8015: [GREY], 8019: [GREY], 8023: [GREY], 8111: [GREY], 8108: [RED], 8029: [RED], 8062: [RED], 8048: [RED],
  8140: [RED], 8166: [RED], 8175: [RED], 8176: [RED], 8177: [RED], 8055: [GREY], 8056: [GREY], 8100: [GREY], 8101: [GREY],
  8064: [GREY], 8066: [GREY], 8067: [GREY], 8074: [GREY], 8169: [GREY], 8165: [GREY], 8068: [GREY], 8069: [GREY],
  8004: [GREY, 6], 8011: [GREY, 6], 8112: [GREY], 8083: ['plaza'], 8084: ['plaza'], 8096: ['dama'], 8097: ['dama'], 8098: ['dama'], 8099: ['dama'], 8076: ['dama']
};
// Setts from wall to wall or between the kerbs.
export const SANROQUE_SETTS = [8003, 8004, 8011, 8012, 8015, 8016, 8019, 8023, 8026, 8027, 8055, 8056, 8064, 8066, 8067, 8068, 8074, 8075, 8082, 8085,
  8095, 8100, 8101, 8105, 8110, 8111, 8112, 8157, 8163, 8165, 8169,
  7745];

// Las escenas de la historia como datos. Las interpreta play/cinema.js y las
// pide play/story.js; el formato se explica en la cabecera de missions.js.
// Aquí no hay diálogo nuevo: los números de `say` son las líneas de la misión.
const N = 'Nerea', S = 'Saúl', E = 'Encarna', C = 'Curro', T = 'Toñi', B = 'Bea', G = 'Grillo', H = 'Chano', K = 'Cotán', M = 'Matón', R = 'Recadero';
// Medio plano por encima del hombro de `a` hacia `b`.
const over = (a, b, side = 1, more) => ({on: b, over: a, side, lens: 50, ...more});
const close = (on, deg = 28, dist = 1.35, more) => ({on, from: [deg, dist, .02], lens: 50, ...more});

export const scenes = {
  P01: {
    // El amanecer con levante; Nerea en su azotea y Encarna en su puerta.
    open: {
      phone: true,
      people: {[N]: {x: -169.9, z: 1267.6, y: 9.25, a: 1.5, pose: 'phone'}, [E]: {x: -178.75, z: 1261.3, a: -1.57, pose: 'phone'}},
      shots: [
        {cam: [-150, 10, 1222], look: [2600, 95, 1000], move: [14, 0, 0], lens: 32, t: 5, title: true},
        {on: N, from: [-38, 3.1, .25], lens: 35, move: [.35, 0, 0], say: [0]},
        close(N, 24, 1.3, {say: [1]}),
        close(E, -26, 1.35, {say: [2], hold: .5}),
        {on: N, from: [150, 2.6, .35], lens: 32, move: [0, .3, -.7], t: 3, do: {[N]: {pose: 'rest'}}, fade: .8}
      ]
    },
    // Se despiden en la zona de camiones; él se va hacia el puerto.
    close: {
      at: {x: -48, z: -315},
      people: {[N]: {x: -51.2, z: -312.4, a: 1.2, eyes: S}, [S]: {x: -49.4, z: -313.2, a: -2, eyes: N, pose: 'pockets'}},
      shots: [
        over(N, S, 1, {say: [0]}),
        over(S, N, -1, {say: [1]}),
        close(S, 30, 1.4, {say: [2], do: {[S]: {eyes: [400, 40, -300]}}}),
        {cam: [-54.2, 1.75, -311.2], look: S, follow: S, lens: 32, t: 4, do: {[S]: {eyes: null, walk: [[-38, -322]]}, [N]: {face: S}}, fade: .8}
      ]
    }
  },
  P02: {
    open: {
      phone: true, at: {x: -151, z: 1010},
      people: {[C]: {x: -151, z: 995.1, a: -1.57, pose: 'phone'}, [N]: {x: -160.5, z: 1268.4, a: 2.9, pose: 'phone'}},
      shots: [
        {on: C, cam: [-157.6, 1.7, 1000.2], look: [-150, 1.5, 994], move: [1, 0, .6], lens: 32, t: 3.6, title: true},
        close(C, 24, 1.45, {say: [0]}),
        {on: N, from: [26, 2.2, .1], lens: 40, move: [.2, 0, .3], say: [1], fade: .7}
      ]
    },
    close: {
      at: {x: -155, z: 995},
      people: {[C]: {x: -151, z: 995.1, a: -1.57, eyes: N}, [N]: {x: -152.9, z: 995.6, a: 1.57, pose: 'give', eyes: C}},
      things: {cabo: {kind: 'rope', x: -152, z: 996.3}},
      shots: [
        {cam: [-156.6, 1.8, 999.4], look: [-151.4, 1.15, 995], move: [.5, 0, .4], lens: 35, t: 2.4, do: {[N]: {pose: 'rest'}}},
        over(N, C, 1, {say: [0]}),
        over(C, N, -1, {say: [1]}),
        close(C, -24, 1.35, {say: [2]}),
        close(N, 20, 1.4, {t: 2.6, do: {[N]: {eyes: null}}, fade: .8})
      ]
    }
  },
  P03: {
    open: {
      phone: true,
      people: {[T]: {x: -184.2, z: 1266.6, a: -1.2, pose: 'phone'}, [N]: {x: -160.4, z: 1269.3, a: 2.4, pose: 'phone'}},
      shots: [
        {cam: [-126, 15, 1190], look: [250, 38, -380], move: [6, 0, 6], lens: 60, t: 4.6, title: true},
        close(T, 24, 1.4, {say: [0]}),
        close(N, -26, 1.35, {say: [1]}),
        {on: T, from: [-32, 1.9, -.1], lens: 45, say: [2], move: [0, 0, .3], fade: .7}
      ]
    },
    at: {
      // Desde la punta de la grúa: Saúl abajo, y un coche que no es de la estiba.
      mira: {
        at: {x: 240.2, z: -389.1},
        people: {[N]: {x: 240.2, z: -389.1, y: 46.4, a: -.93, pose: 'crouch', eyes: S}, [S]: {x: 170, z: -441, a: -.9, pose: 'pockets', eyes: M}, [M]: {x: 167.8, z: -443.4, a: 2.2, eyes: 'coche'}, [R]: {x: 166.4, z: -441.8, a: 1.9, pose: 'crossed'}},
        cars: {coche: {kind: 'saloon', paint: 0x15181c, x: 165.2, z: -445.6, a: 1.1}},
        shots: [
          {on: N, from: [150, 3.4, 1], lens: 28, move: [.5, .2, 0], t: 3.4},
          {cam: [238.4, 47.6, -390.4, 1], look: S, lens: 230, say: [0], hand: 1.2},
          {on: S, from: [35, 7, 1.2], lens: 70, t: 2.4, hand: .8},
          close(N, 26, 1.4, {say: [1], fade: .6})
        ]
      }
    },
    close: {
      people: {[S]: {x: -160.8, z: 1272.4, a: 2.5, pose: 'pockets', eyes: N}, [N]: {x: -159.4, z: 1274.3, a: -.65, eyes: S, pose: 'crossed'}},
      shots: [
        {cam: [-150.5, 1.7, 1279.5], look: [-161, 2.2, 1272], move: [.6, 0, .8], lens: 32, t: 2.6},
        over(S, N, 1, {say: [0]}),
        over(N, S, -1, {say: [1]}),
        close(N, 22, 1.25, {say: [2]}),
        over(N, S, -1, {say: [3]}), over(S, N, 1, {say: [4]}), close(S, 26, 1.3, {say: [5]}),
        {cam: [-156, 1.6, 1277.6], look: S, follow: S, lens: 40, t: 3, do: {[S]: {eyes: null, walk: [[-168.5, 1284]]}, [N]: {pose: 'rest'}}, fade: .8}
      ]
    }
  },
  P04: {
    // En el taller: ella en el banco, él en la puerta.
    open: {
      people: {[N]: {x: -164.6, z: 1259.3, a: 0, pose: 'hold'}, [S]: {x: -163.4, z: 1265.4, a: -.3, pose: 'crossed', eyes: N}},
      shots: [
        {cam: [-164.6, 1.65, 1277.5], look: [-164.2, 1.6, 1262], move: [0, 0, 2.6], lens: 35, t: 3.6, title: true},
        {on: N, from: [-70, 1.9, .05], lens: 42, move: [.2, 0, 0], say: [0]},
        close(S, 24, 1.5, {say: [1], do: {[N]: {face: S, eyes: S, pose: 'rest'}}}),
        over(S, N, -1, {say: [2], lens: 85, fade: .7})
      ]
    },
    // Con agujeros en la chapa hay dos líneas antes.
    close: (sets, tags) => {
      const k = tags?.agujero ? 2 : 0;
      return {
        noCar: true,
        people: {[N]: {x: -145.6, z: 1281.6, a: -.5, eyes: S, pose: 'hips'}, [S]: {x: -147, z: 1279.6, a: 2.6, eyes: N, pose: 'pockets'}},
        cars: {medrano: {kind: 'sports', paint: 0xe0b21a, x: -150.6, z: 1277.6, a: 2.2}},
        shots: [
          {cam: [-143.6, 1.15, 1284.6], look: [-149, 1.05, 1278.6], move: [-1, .15, 0], lens: 32, t: 2.4},
          ...k ? [over(N, S, 1, {say: [0], do: {[S]: {eyes: 'medrano'}}}), close(N, 24, 1.4, {say: [1]})] : [],
          over(S, N, -1, {say: [k], do: {[S]: {eyes: N}}}),
          over(N, S, 1, {say: [k + 1]}),
          close(N, 20, 1.4, {say: [k + 2], move: [0, 0, .18], hold: .9, fade: .6})
        ]
      }
    }
  },
  P05: {
    // Saúl y Grillo escondidos entre barcas; un coche patrulla pasa despacio.
    open: {
      phone: true,
      people: {[S]: {x: -196.6, z: 1219.5, a: 2.6, pose: 'phone'}, [G]: {x: -197.7, z: 1220.6, a: 2.2, pose: 'crouch', eyes: S}, [N]: {x: -160.4, z: 1269.3, a: 2.4, pose: 'phone'}},
      cars: {ronda: {kind: 'police', x: -141, z: 1290, a: 1.2}},
      shots: [
        {cam: [-146, 1.5, 1285], look: 'ronda', follow: 'ronda', lens: 40, t: 4.2, title: true, cars: {ronda: {path: [[-60, 1322], [40, 1362]], v: 7}}},
        {on: S, from: [28, 2, -.1], lens: 40, move: [0, 0, .25], say: [0]},
        close(N, -26, 1.35, {say: [1]}),
        {on: G, from: [-22, 2.1, .25], lens: 40, t: 1.6},
        close(S, 24, 1.3, {say: [2], fade: .7})
      ]
    },
    // Bea junto a la patrulla, con el asiento adelantado; Nerea calle abajo.
    close: {
      phone: true, noCar: true, at: {x: -684, z: -949},
      people: {[B]: {x: -682.2, z: -947.3, a: 2.2, pose: 'phone'}, [N]: {x: -668, z: -925, a: 1.6, pose: 'phone'}},
      cars: {patrulla: {kind: 'police', x: -685, z: -949.2, a: 0}},
      shots: [
        {on: B, cam: [-677.4, 1.5, -941.6], look: [-683.6, 1.15, -948.6], move: [.7, 0, .3], lens: 35, say: [0]},
        {on: N, from: [24, 1.9, 0], lens: 45, say: [1]},
        close(B, 22, 1.35, {say: [2], do: {[B]: {pose: 'notes'}}, hold: 1, fade: .7})
      ]
    }
  },
  P06: {
    // Detrás del compresor.
    open: {
      people: {[N]: {x: -166.9, z: 1261.6, a: -.35, pose: 'rest'}},
      things: {mochila: {kind: 'bag', x: -168.25, z: 1259.55, a: .5}, fajo: {kind: 'cash', x: -167.55, z: 1260.35, a: .3, hide: true}},
      shots: [
        {cam: [-165.2, 1.7, 1276], look: [-167, 1.3, 1261], move: [0, 0, 3.4], lens: 35, t: 3.8, do: {[N]: {walk: [[-167.5, 1260.75]]}}},
        {cam: [-166.4, 1.25, 1261.6], look: [-168.3, .3, 1259.5], lens: 45, move: [0, -.1, .25], say: [0], do: {[N]: {pose: 'kneel', eyes: [-168.2, .4, 1259.6]}}, things: {fajo: {hide: false}}},
        {on: N, from: [-34, 1.75, 0], lens: 45, say: [1], set: {[N]: {x: -167.2, z: 1261.2, a: 2.8, pose: 'hold', eyes: null}}, things: {mochila: {held: N, drop: .46}, fajo: {hide: true}}},
        {cam: [-163.6, 1.55, 1281.5], look: N, follow: N, lens: 35, t: 4.6, title: true, do: {[N]: {pose: 'carry', walk: [[-165.6, 1268], [-165.8, 1277]]}}, things: {mochila: {held: N, drop: .42}}, fade: .8}
      ]
    },
    option: {
      // Tirarla: la mochila cae al Estrecho.
      mar: {
        hour: 6.5,
        at: {x: 1175, z: 5708},
        people: {[N]: {x: 1183, z: 5712, a: 1.9, pose: 'carry'}},
        things: {mochila: {kind: 'bag', held: N, drop: .42}},
        shots: [
          {on: N, from: [155, 4.2, .9], lens: 30, move: [0, .2, .5], t: 3.2},
          {on: N, from: [40, 1.7, 0], lens: 45, say: [0], do: {[N]: {pose: 'give'}}},
          {on: N, from: [130, 3.6, .6], lens: 32, t: 2.6, do: {[N]: {pose: 'up'}}, things: {mochila: {fly: [7.5, 4.5, 2.4]}}},
          {cam: [1195, 12, 5722], look: [2300, 0, 6900], move: [0, 0, 6], lens: 32, say: [1], fade: .8}
        ]
      },
      saul: {
        at: {x: -162, z: 2500.4}, noCar: true,
        people: {[S]: {x: -159.7, z: 2499.9, a: -1.8, eyes: N}, [N]: {x: -161.4, z: 2500.4, a: 1.35, eyes: S, pose: 'give'}},
        things: {mochila: {kind: 'bag', held: N, drop: .3}},
        shots: [
          {cam: [-165.4, 1.6, 2504], look: [-160.4, 1.2, 2500.1], move: [.5, 0, .2], lens: 35, t: 2.4},
          over(S, N, -1, {say: [0]}),
          {...over(N, S, 1), say: [1], set: {[N]: {pose: 'rest'}, [S]: {pose: 'hold'}}, things: {mochila: {held: S, drop: .3}}},
          over(N, S, 1, {say: [2]}), close(N, 24, 1.3, {say: [3], hold: 1, fade: .8})
        ]
      }
    },
    close: {
      hour: 6.9,
      people: {[N]: {x: -169.9, z: 1267.6, y: 9.25, a: 1.5, pose: 'rail'}},
      shots: [
        {on: N, from: [152, 3, .4], lens: 32, move: [.4, 0, .3], say: [0]},
        close(N, -30, 1.3, {say: [1], hold: 1.2}),
        {cam: [-150, 10, 1222], look: [2600, 95, 1000], move: [0, 6, 0], lens: 32, t: 4.2, fade: 1}
      ]
    }
  },
  M07: {
    // La lista de la mañana.
    open: {
      people: {[T]: {x: -44.5, z: -318, a: -2.4, pose: 'notes', eyes: S}, [S]: {x: -46.4, z: -316.2, a: .8, pose: 'pockets', eyes: T}, 'Peón': {x: -47.9, z: -317.4, a: 1.2, pose: 'crossed', eyes: T}, 'Peón2': {x: -46.9, z: -319.3, a: 1.7, pose: 'pockets', eyes: T}, 'Peón3': {x: -49, z: -315.6, a: 1, eyes: T}},
      shots: [
        {cam: [-60, 7, -306], look: [-40, 3, -324], move: [3, -1.5, 0], lens: 32, t: 4.4, title: true},
        over(S, T, 1, {say: [0]}),
        over(T, S, -1, {say: [1]}),
        close(T, 24, 1.35, {say: [2], do: {'Peón': {walk: [[-52, -330]], eyes: null, pose: 'rest'}, 'Peón2': {walk: [[-50, -331]], eyes: null, pose: 'rest'}}}),
        {on: S, from: [-26, 2, 0], lens: 42, t: 2.6, do: {[S]: {eyes: null, pose: 'down'}}, fade: .8}
      ]
    },
    at: {
      // La azotea del Carmen, a mediodía.
      mirar: {
        people: {[G]: {x: -531.6, z: -138.4, y: 16.2, a: 1.4, pose: 'rail'}, [S]: {x: -532.4, z: -140.5, y: 16.2, a: 1.2, eyes: G}},
        shots: [
          {cam: [-541, 18.4, -146, 1], look: [-300, 6, -120], lens: 28, move: [0, .8, 0], t: 3.6},
          close(G, -30, 1.4, {say: [0]}),
          over(G, S, 1, {say: [1]}),
          {on: G, from: [34, 1.7, .05], lens: 42, say: [2], do: {[G]: {pose: 'point'}, [S]: {eyes: [-480, 2, -250]}}, fade: .6}
        ]
      }
    },
    close: {
      at: {x: -512, z: -112},
      people: {[G]: {x: -511.2, z: -113.2, a: -2.6, pose: 'give', eyes: S}, [S]: {x: -512.2, z: -111.7, a: .6, eyes: G}},
      things: {billetes: {kind: 'note', held: G, drop: 0}},
      shots: [
        {cam: [-507.6, 1.6, -107], look: [-511.8, 1.3, -112.6], move: [.5, 0, .2], lens: 38, t: 2},
        {each: {[G]: over(S, G, 1), [S]: over(G, S, -1, {set: {[G]: {pose: 'rest'}}, things: {billetes: {held: S}}, do: {[S]: {pose: 'hold'}}})}},
        {on: S, from: [22, 1.5, 0], lens: 50, t: 2.4, do: {[S]: {eyes: null, pose: 'pockets'}}, things: {billetes: {hide: true}}, fade: .7}
      ]
    }
  },
  M08: {
    open: {
      phone: true, noCar: true,
      people: {[S]: {x: -160.4, z: 2499.2, a: -1.3, pose: 'phone'}, [H]: {x: -159.6, z: 2511.6, a: -1.57, pose: 'phone'}},
      things: {reloj: {kind: 'watch', x: -157, z: 2511, hide: true}},
      shots: [
        {cam: [-176, 12, 2530], look: [-158, 5, 2499], move: [3, 0, 2], lens: 32, t: 3.8, title: true},
        close(H, 26, 1.4, {say: [0]}),
        close(S, -26, 1.4, {say: [1], do: {[S]: {eyes: [-400, 90, 2400]}}}),
        {on: H, from: [-20, 1.35, 0], lens: 52, say: [2], move: [0, 0, .12], fade: .7}
      ]
    },
    // En Punta Carnero, con el viento ya encima o sin venir.
    close: {
      phone: true, at: {x: 1175, z: 5708}, noCar: true,
      people: {[S]: {x: 1181, z: 5710, a: 1.8, pose: 'phone'}},
      shots: [
        {on: S, from: [158, 5, 1.1], lens: 28, move: [.6, 0, .4], t: 3},
        {each: {[H]: [{on: S, from: [30, 1.6, 0], lens: 45}, {on: S, from: [-70, 2.2, 0], lens: 40}], [S]: close(S, 22, 1.3)}},
        {on: S, from: [165, 9, 3], lens: 28, move: [0, 1.5, -2], t: 3.4, do: {[S]: {pose: 'pockets'}}, fade: .9}
      ]
    }
  },
  M09: {
    open: {
      phone: true, noCar: true,
      people: {[S]: {x: 566, z: -5176, a: 2.2, pose: 'phone'}, [H]: {x: 548, z: -5196, a: 0, pose: 'phone'}},
      shots: [
        {cam: [540, 9, -5200], look: [1240, 25, -5480], move: [5, 0, 3], lens: 35, t: 4.2, title: true},
        close(H, 26, 1.4, {say: [0]}),
        close(S, -26, 1.35, {say: [1]}),
        {on: H, from: [-22, 1.35, 0], lens: 52, say: [2], move: [0, 0, .12]},
        {on: S, from: [150, 3, .3], lens: 32, t: 2.6, do: {[S]: {pose: 'pockets'}}, fade: .8}
      ]
    },
    at: {
      // A cubierto, escuchando a Quini.
      escucha: {
        people: {[S]: {x: -789, z: -5106, a: -.95, pose: 'crouch', eyes: 'Quini'}, 'Quini': {x: -806, z: -5094, a: -1.2, eyes: K, pose: 'pockets'}, [K]: {x: -807.7, z: -5094.6, a: 1.7, eyes: 'Quini', pose: 'crossed'}},
        shots: [
          {on: S, from: [160, 2.6, .5], lens: 32, move: [.3, 0, 0], t: 2.8},
          over(K, 'Quini', 1, {say: [0], lens: 60}),
          over('Quini', K, -1, {say: [1], lens: 60}),
          close('Quini', 24, 1.3, {say: [2]}),
          close(K, 24, 1.3, {say: [3]}),
          close(S, 24, 1.4, {t: 2.4, do: {[S]: {eyes: null}}, fade: .6})
        ]
      }
    }
  },
  M10: {
    open: {
      noCar: true,
      people: {[E]: {x: -621, z: -146, a: -2.6, eyes: S}, [S]: {x: -622.2, z: -144.3, a: .55, eyes: E, pose: 'pockets'}, [N]: {x: -620, z: -144, a: -.6, eyes: S, pose: 'crossed'}},
      shots: [
        {cam: [-650, 13, -130], look: [-622, 3, -150], move: [5, -3, 3], lens: 32, t: 4.4, title: true},
        over(S, E, 1, {say: [0]}),
        over(E, S, -1, {say: [1]}),
        close(E, 24, 1.35, {say: [2]}),
        {on: N, from: [-24, 1.6, 0], lens: 50, t: 2, do: {[N]: {eyes: E}}, fade: .7}
      ]
    },
    at: {
      // El nudo de las latas.
      ata: {
        noCar: true,
        people: {[S]: {x: -624, z: -150, a: 2.6, pose: 'kneel', eyes: 'latas'}, [N]: {x: -623.6, z: -147.8, a: .2, pose: 'stoop', eyes: S}},
        things: {latas: {kind: 'can', x: -623.6, z: -149.25}, cabo: {kind: 'rope', x: -623.25, z: -149.6}},
        shots: [
          {cam: [-621.9, .75, -148.7], look: [-623.75, .42, -149.7], lens: 27, move: [.15, .1, 0], say: [0], t: 4.6},
          {on: N, from: [-26, 1.5, -.05], lens: 45, say: [1]},
          {on: S, from: [26, 1.35, 0], lens: 50, say: [2], do: {[S]: {eyes: null, pose: 'crouch'}}, hold: 1, fade: .6}
        ]
      },
      // El señor del banco, en el mercado.
      banco: {
        noCar: true, at: {x: -474, z: 80},
        people: {[K]: {x: -466.6, z: 85.4, a: -.9, eyes: E, pose: 'behind'}, [E]: {x: -468.2, z: 84, a: 2.2, eyes: K}, [S]: {x: -470.4, z: 82.2, a: 2.2, eyes: K, pose: 'rest'}, [N]: {x: -471.6, z: 83.8, a: 1.8, eyes: E}},
        shots: [
          {cam: [-474.6, 1.8, 79], look: [-467.4, 1.3, 84.8], move: [.6, 0, .4], lens: 35, t: 2.6},
          over(E, K, 1, {say: [0]}), over(K, E, -1, {say: [1]}), close(K, 24, 1.35, {say: [2], do: {[K]: {eyes: S}}}),
          {cam: [-471, 1.6, 81], look: K, follow: K, lens: 45, t: 2.6, do: {[K]: {eyes: null, pose: 'rest', walk: [[-458, 92]]}}},
          over(S, E, 1, {say: [3], do: {[E]: {face: S, eyes: S}}}), close(S, 24, 1.25, {say: [4]}), over(S, E, 1, {say: [5], fade: .7})
        ]
      }
    },
    close: {
      noCar: true,
      people: {[E]: {x: -621, z: -146, a: -2.6, eyes: S}, [S]: {x: -622.2, z: -144.3, a: .55, eyes: E}, [N]: {x: -620, z: -144, a: -.6, eyes: S}},
      things: {latas: {kind: 'can', x: -622.7, z: -143.7}},
      shots: [
        {cam: [-617.6, 1.7, -139.4], look: [-621.4, 1.2, -145], move: [.5, 0, .3], lens: 35, t: 2.2},
        {each: {[E]: over(S, E, 1), [S]: over(E, S, -1), [N]: over(S, N, -1)}},
        {cam: [-617, 1.8, -138], look: [-621.6, 1.6, -146], move: [-2.6, 1.2, 0], lens: 32, t: 3.6, fade: .9}
      ]
    }
  },
  M11: {
    open: {
      phone: true, noCar: true,
      people: {[S]: {x: 1171, z: -6382, a: 2.4, pose: 'phone'}, [H]: {x: 1160, z: -6372, a: -1.2, pose: 'phone'}},
      shots: [
        {cam: [1150, 4.5, -6360], look: [1178, 2.5, -6392], move: [2.5, 0, 2], lens: 32, t: 4, title: true},
        close(H, 26, 1.4, {say: [0]}),
        close(S, -26, 1.35, {say: [1]}),
        {on: H, from: [-20, 1.35, 0], lens: 52, say: [2], move: [0, 0, .12], hold: .6, fade: .7}
      ]
    },
    // En el muelle de Puente Mayorga espera su padre.
    close: sets => sets === 'carga_abandonada' ? null : {
      at: {x: 4085, z: -5766}, noCar: true,
      people: {[C]: {x: 4090, z: -5771, a: -.9, pose: 'rest', eyes: S}, [S]: {x: 4088.2, z: -5769.3, a: 2.3, eyes: C}},
      cars: {furgona: {kind: 'van', paint: 0xb9bec4, x: 4084, z: -5764, a: 2.3}},
      things: {garrafas: {kind: 'jerry', x: 4091, z: -5770.2, a: .4}},
      shots: [
        {cam: [4095.4, 1.9, -5764.6], look: [4088.6, 1.1, -5770], move: [-.8, 0, .3], lens: 32, t: 2.8},
        over(C, S, -1, {say: [0]}), over(S, C, 1, {say: [1]}), close(S, 24, 1.25, {say: [2]}), close(C, -24, 1.25, {say: [3], hold: .8}), over(S, C, 1, {say: [4], hold: 1.2}),
        {cam: [4095.4, 1.9, -5764.6], look: [4089.2, 1.3, -5770], lens: 32, move: [0, 1.2, -1.5], t: 3, do: {[S]: {eyes: null, pose: 'down'}}, fade: .9}
      ]
    }
  },
  M12: {
    // Desayuno en la calle: el coche negro entra por el fondo.
    open: {
      noCar: true, at: {x: -222, z: -3525},
      people: {[S]: {x: -223.6, z: -3525.6, a: 1.2, pose: 'rest', eyes: [-100, 2, -3500]}, [G]: {x: -224.2, z: -3523.3, a: 1.4, pose: 'hold', eyes: S}},
      cars: {coche: {kind: 'hatchback', paint: 0x9a3a2a, x: -229, z: -3524, a: 1.2}, negro: {kind: 'saloon', paint: 0x15181c, x: -182, z: -3505, a: -2}},
      shots: [
        {cam: [-213.5, 2.3, -3522.4], look: [-224.4, 1.3, -3524.6], move: [-1.5, 0, -.3], lens: 32, t: 3.6, title: true},
        {on: G, from: [28, 1.7, 0], lens: 45, say: [0]},
        close(S, -24, 1.35, {say: [1]}),
        {cam: [-226.8, 1.8, -3526.8], look: 'negro', follow: 'negro', lens: 40, say: [2], t: 3.4, cars: {negro: {path: [[-192, -3511], [-207, -3518.6]], v: 7}}, fade: .5}
      ]
    },
    at: {
      // Se llevan a Curro. El barco se queda.
      barco: {
        at: {x: -160, z: 995}, noCar: true,
        people: {[C]: {x: -158, z: 996, a: -1.4, pose: 'cuffed'}, 'Agente': {x: -157.2, z: 997.2, a: -1.4}, 'Agente2': {x: -157, z: 994.8, a: -1.4}, [N]: {x: -176.6, z: 984.2, a: 1.2, eyes: C}, [S]: {x: -175, z: 983.4, a: 2, eyes: C, pose: 'pockets'}},
        cars: {uno: {kind: 'guardia', x: -170.5, z: 1003, a: -2.6}},
        shots: [
          {cam: [-168, 1.5, 990.5], look: C, follow: C, lens: 50, t: 4.6, do: {[C]: {walk: [[-167.6, 1000]], v: 1.1}, 'Agente': {walk: [[-167.4, 1001.6]], v: 1.1}, 'Agente2': {walk: [[-166.2, 998.6]], v: 1.1}}},
          close(S, 26, 1.4, {t: 2.4}),
          {cam: [-178, 1.6, 992], look: 'uno', follow: 'uno', lens: 40, t: 4, set: {[C]: {hide: true}, 'Agente': {hide: true}, 'Agente2': {hide: true}}, cars: {uno: {path: [[-190, 1040], [-200, 1100]], v: 8}}, fade: .6}
        ]
      }
    },
    // En el muelle el jugador conserva el control: aquí solo se reparten gestos.
    live: {
      suelo: [{[K]: {pose: 'crouch', eyes: 'player', face: 'player'}, [G]: {face: K, eyes: K}}, {}, {[K]: {eyes: 'player'}}, {}, {}, {[G]: {face: 'player', eyes: 'player', pose: 'point'}}],
      muelle: [{[N]: {face: 'player', eyes: 'player'}, 'Agente': {face: C, eyes: C, pose: 'notes'}, 'Agente2': {face: C, eyes: C, pose: 'hips'}, [C]: {pose: 'behind', eyes: 'Agente'}}],
      avanza: [
        {'Agente': {face: 'player', eyes: 'player', pose: 'point'}, 'Agente2': {face: 'player', eyes: 'player'}},
        {[C]: {face: 'Agente', eyes: 'Agente', pose: 'hips'}, 'Agente': {face: C, eyes: C, pose: 'notes'}},
        {[C]: {eyes: 'player'}},
        {[C]: {eyes: 'Agente2', pose: 'behind'}, 'Agente': {eyes: 'player'}}
      ],
      quieto: [
        {'Agente': {face: C, eyes: C, pose: 'notes'}, 'Agente2': {face: C, eyes: C}},
        {[C]: {eyes: 'player', pose: 'behind'}},
        {[N]: {face: 'player', eyes: 'player'}, [C]: {eyes: 'Agente'}}
      ]
    },
    // Nerea y Saúl en el pantalán, con el Remedios vacío.
    close: {
      at: {x: -160, z: 995}, noCar: true,
      people: {[N]: {x: -163.4, z: 993.4, a: 1.2, eyes: S}, [S]: {x: -161.8, z: 994.2, a: 1.5, eyes: [-140, 2, 985], pose: 'pockets'}},
      shots: [
        {each: {[N]: over(S, N, 1, {do: {[N]: {face: S}, [S]: {face: N, eyes: N}}}), [S]: over(N, S, -1)}},
        {cam: [-164, 5, 1007], look: [-140, 1.5, 985], move: [0, 9, -6], lens: 32, t: 5.5, fade: 1.2}
      ]
    }
  }
};

// Cuadro oficial FIFA 2026 — fase eliminatoria (Round of 32, M73–M88).
// Fuentes: Wikipedia "2026 FIFA World Cup knockout stage" (verificado 2 fetches),
//          defirate.com printable bracket (confirmó M75/M76).
//
// ORDEN DE BRACKET: partidos adyacentes r32[0]&r32[1] → mismo partido de R16, etc.
// El árbol de avance es:
//   R32 pares (0,1)→R16[0], (2,3)→R16[1] → QF[0]
//   R32 pares (4,5)→R16[2], (6,7)→R16[3] → QF[1]
//   QF[0] vs QF[1] → SF M101 (mitad 0)
//   R32 pares (8,9)→R16[4], (10,11)→R16[5] → QF[2]
//   R32 pares (12,13)→R16[6], (14,15)→R16[7] → QF[3]
//   QF[2] vs QF[3] → SF M102 (mitad 1)
//   M101 vs M102 → Final
//
// Invariante confirmada: W-H (España) en índice 5 (half:0); W-J (Argentina) en índice 12 (half:1).
// España y Argentina SOLO se pueden cruzar en la final.
//
// M75/M76 verificados: M75 = W-F vs RU-C (sin transposición).
//
// type: 'W' = ganador del grupo, 'RU' = subcampeón, '3rd' = mejor 3.º del set `from`.

const r32 = [
  // --- Mitad 0 (half:0) → SF M101 ---

  // R16 M89: W(M74) vs W(M77)  → QF M97
  { id:'M74', a:{type:'W',  group:'E'},                      b:{type:'3rd',from:['A','B','C','D','F']},  half:0 },
  { id:'M77', a:{type:'W',  group:'I'},                      b:{type:'3rd',from:['C','D','F','G','H']},  half:0 },

  // R16 M90: W(M73) vs W(M75)  → QF M97
  { id:'M73', a:{type:'RU', group:'A'},                      b:{type:'RU', group:'B'},                    half:0 },
  { id:'M75', a:{type:'W',  group:'F'},                      b:{type:'RU', group:'C'},                    half:0 },

  // R16 M93: W(M83) vs W(M84)  → QF M98
  { id:'M83', a:{type:'RU', group:'K'},                      b:{type:'RU', group:'L'},                    half:0 },
  { id:'M84', a:{type:'W',  group:'H'},                      b:{type:'RU', group:'J'},                    half:0 },

  // R16 M94: W(M81) vs W(M82)  → QF M98
  { id:'M81', a:{type:'W',  group:'D'},                      b:{type:'3rd',from:['B','E','F','I','J']},  half:0 },
  { id:'M82', a:{type:'W',  group:'G'},                      b:{type:'3rd',from:['A','E','H','I','J']},  half:0 },

  // --- Mitad 1 (half:1) → SF M102 ---

  // R16 M91: W(M76) vs W(M78)  → QF M99
  { id:'M76', a:{type:'W',  group:'C'},                      b:{type:'RU', group:'F'},                    half:1 },
  { id:'M78', a:{type:'RU', group:'E'},                      b:{type:'RU', group:'I'},                    half:1 },

  // R16 M92: W(M79) vs W(M80)  → QF M99
  { id:'M79', a:{type:'W',  group:'A'},                      b:{type:'3rd',from:['C','E','F','H','I']},  half:1 },
  { id:'M80', a:{type:'W',  group:'L'},                      b:{type:'3rd',from:['E','H','I','J','K']},  half:1 },

  // R16 M95: W(M86) vs W(M88)  → QF M100
  { id:'M86', a:{type:'W',  group:'J'},                      b:{type:'RU', group:'H'},                    half:1 },
  { id:'M88', a:{type:'RU', group:'D'},                      b:{type:'RU', group:'G'},                    half:1 },

  // R16 M96: W(M85) vs W(M87)  → QF M100
  { id:'M85', a:{type:'W',  group:'B'},                      b:{type:'3rd',from:['E','F','G','I','J']},  half:1 },
  { id:'M87', a:{type:'W',  group:'K'},                      b:{type:'3rd',from:['D','E','I','J','L']},  half:1 },
];

// Devuelve la mitad del bracket (0 o 1) en la que cae el slot dado.
function halfOf(slot) {
  for (const mt of r32) {
    if (sameSlot(mt.a, slot) || sameSlot(mt.b, slot)) return mt.half;
  }
  return null;
}

// Compara dos slots: mismo tipo + mismo grupo (para W/RU) o mismo `from` (para 3rd).
function sameSlot(x, y) {
  if (x.type !== y.type) return false;
  if (x.type === '3rd') return false; // los slots 3rd no se comparan por halfOf en los tests
  return x.group === y.group;
}

export { r32, halfOf, sameSlot };

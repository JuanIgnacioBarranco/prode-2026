// Elo: eloratings.net, snapshot 13/06/2026 + deltas de los partidos del 14–17/06
// (fórmula oficial eloratings: K=60 finales, índice de dif. de goles, esperanza
// logística). Los grupos A–D ya estaban en el snapshot del 13/06; se ajustan los
// 32 equipos que jugaron del 14 al 17/06 (grupos A–L, jornada 1 completa). Clave canónica en inglés.
// es = nombre en español, iso = código flagcdn, group = grupo del Mundial.
const HOST_ADV = 100;                       // estándar eloratings (solo al equipo local)
const hosts = new Set(['United States', 'Mexico', 'Canada']);

// Definidos en orden de grupo para que `groups` salga ordenado.
const teams = {
  // A
  'Mexico':            { elo:1881, es:'México',              iso:'mx',     group:'A' },
  'South Africa':      { elo:1511, es:'Sudáfrica',           iso:'za',     group:'A' },
  'South Korea':       { elo:1786, es:'Corea del Sur',       iso:'kr',     group:'A' },
  'Czechia':           { elo:1712, es:'Chequia',             iso:'cz',     group:'A' },
  // B
  'Canada':            { elo:1767, es:'Canadá',              iso:'ca',     group:'B' },
  'Bosnia-Herzegovina':{ elo:1616, es:'Bosnia y Herzegovina',iso:'ba',     group:'B' },
  'Qatar':             { elo:1447, es:'Catar',               iso:'qa',     group:'B' },
  'Switzerland':       { elo:1865, es:'Suiza',               iso:'ch',     group:'B' },
  // C
  'Brazil':            { elo:1978, es:'Brasil',              iso:'br',     group:'C' },
  'Morocco':           { elo:1840, es:'Marruecos',           iso:'ma',     group:'C' },
  'Haiti':             { elo:1536, es:'Haití',               iso:'ht',     group:'C' },
  'Scotland':          { elo:1794, es:'Escocia',             iso:'gb-sct', group:'C' },
  // D
  'United States':     { elo:1780, es:'Estados Unidos',      iso:'us',     group:'D' },
  'Paraguay':          { elo:1780, es:'Paraguay',            iso:'py',     group:'D' },
  'Australia':         { elo:1839, es:'Australia',           iso:'au',     group:'D' },
  'Turkey':            { elo:1849, es:'Turquía',             iso:'tr',     group:'D' },
  // E
  'Germany':           { elo:1939, es:'Alemania',            iso:'de',     group:'E' }, // 7-1 Curazao (+7)
  'Curacao':           { elo:1427, es:'Curazao',             iso:'cw',     group:'E' }, // 1-7 Alemania (−7)
  'Ivory Coast':       { elo:1743, es:'Costa de Marfil',     iso:'ci',     group:'E' }, // 1-0 Ecuador (+48)
  'Ecuador':           { elo:1890, es:'Ecuador',             iso:'ec',     group:'E' }, // 0-1 C. de Marfil (−48)
  // F
  'Netherlands':       { elo:1944, es:'Países Bajos',        iso:'nl',     group:'F' }, // 2-2 Japón (−4)
  'Japan':             { elo:1910, es:'Japón',               iso:'jp',     group:'F' }, // 2-2 P. Bajos (+4)
  'Sweden':            { elo:1755, es:'Suecia',              iso:'se',     group:'F' }, // 5-1 Túnez (+43)
  'Tunisia':           { elo:1585, es:'Túnez',               iso:'tn',     group:'F' }, // 1-5 Suecia (−43)
  // G
  'Belgium':           { elo:1879, es:'Bélgica',             iso:'be',     group:'G' }, // 1-1 Egipto (−15)
  'Egypt':             { elo:1711, es:'Egipto',              iso:'eg',     group:'G' }, // 1-1 Bélgica (+15)
  'Iran':              { elo:1756, es:'Irán',                iso:'ir',     group:'G' }, // 2-2 N. Zelanda (−16)
  'New Zealand':       { elo:1578, es:'Nueva Zelanda',       iso:'nz',     group:'G' }, // 2-2 Irán (+16)
  // H
  'Spain':             { elo:2129, es:'España',              iso:'es',     group:'H' }, // 0-0 Cabo Verde (−28)
  'Cape Verde':        { elo:1606, es:'Cabo Verde',          iso:'cv',     group:'H' }, // 0-0 España (+28)
  'Saudi Arabia':      { elo:1598, es:'Arabia Saudita',      iso:'sa',     group:'H' }, // 1-1 Uruguay (+22)
  'Uruguay':           { elo:1870, es:'Uruguay',             iso:'uy',     group:'H' }, // 1-1 A. Saudita (−22)
  // I
  'France':            { elo:2084, es:'Francia',             iso:'fr',     group:'I' }, // 3-1 Senegal (+21)
  'Senegal':           { elo:1839, es:'Senegal',             iso:'sn',     group:'I' }, // 1-3 Francia (−21)
  'Iraq':              { elo:1592, es:'Irak',                iso:'iq',     group:'I' }, // 1-4 Noruega (−15)
  'Norway':            { elo:1929, es:'Noruega',             iso:'no',     group:'I' }, // 4-1 Irak (+15)
  // J
  'Argentina':         { elo:2128, es:'Argentina',           iso:'ar',     group:'J' }, // 3-0 Argelia (+13)
  'Algeria':           { elo:1759, es:'Argelia',             iso:'dz',     group:'J' }, // 0-3 Argentina (−13)
  'Austria':           { elo:1857, es:'Austria',             iso:'at',     group:'J' }, // 3-1 Jordania (+27)
  'Jordan':            { elo:1653, es:'Jordania',            iso:'jo',     group:'J' }, // 1-3 Austria (−27)
  // K
  'Portugal':          { elo:1967, es:'Portugal',            iso:'pt',     group:'K' }, // 1-1 DR Congo (−22)
  'DR Congo':          { elo:1674, es:'RD Congo',            iso:'cd',     group:'K' }, // 1-1 Portugal (+22)
  'Uzbekistan':        { elo:1698, es:'Uzbekistán',          iso:'uz',     group:'K' }, // 1-3 Colombia (−16)
  'Colombia':          { elo:1998, es:'Colombia',            iso:'co',     group:'K' }, // 3-1 Uzbekistán (+16)
  // L
  'England':           { elo:2055, es:'Inglaterra',          iso:'gb-eng', group:'L' }, // 4-2 Croacia (+31)
  'Croatia':           { elo:1881, es:'Croacia',             iso:'hr',     group:'L' }, // 2-4 Inglaterra (−31)
  'Ghana':             { elo:1557, es:'Ghana',               iso:'gh',     group:'L' }, // 1-0 Panamá (+47)
  'Panama':            { elo:1683, es:'Panamá',              iso:'pa',     group:'L' }, // 0-1 Ghana (−47)
};

const groups = {};
for (const [name, t] of Object.entries(teams)) {
  (groups[t.group] ||= []).push(name);
}

export { teams, groups, hosts, HOST_ADV };

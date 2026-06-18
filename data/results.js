// Partidos de fase de grupos ya jugados, con marcador real.
// Claves de equipo = canónicas en inglés (igual que data/teams.js).
// IMPORTANTE: solo van resultados de TIEMPO COMPLETO (full-time). Nunca marcadores
// en vivo / en curso: condicionar el modelo con un partido sin terminar da conclusiones
// falsas (asumiría que el resto del partido no se juega).
const played = [
  // --- Jornada 1, grupos A–D (11–13/06) ---
  { group:'A', home:'Mexico',        away:'South Africa',        hs:2, as:0 },
  { group:'A', home:'South Korea',   away:'Czechia',             hs:2, as:1 },
  { group:'B', home:'Canada',        away:'Bosnia-Herzegovina',  hs:1, as:1 },
  { group:'B', home:'Qatar',         away:'Switzerland',         hs:1, as:1 },
  { group:'C', home:'Brazil',        away:'Morocco',             hs:1, as:1 },
  { group:'C', home:'Scotland',      away:'Haiti',               hs:1, as:0 },
  { group:'D', home:'United States', away:'Paraguay',            hs:4, as:1 },
  { group:'D', home:'Australia',     away:'Turkey',              hs:2, as:0 },
  // --- Jornada 1, grupos E–J (14–16/06) — finales verificados (CBS Sports + ESPN) ---
  { group:'E', home:'Germany',       away:'Curacao',             hs:7, as:1 },
  { group:'E', home:'Ivory Coast',   away:'Ecuador',             hs:1, as:0 },
  { group:'F', home:'Netherlands',   away:'Japan',               hs:2, as:2 },
  { group:'F', home:'Sweden',        away:'Tunisia',             hs:5, as:1 },
  { group:'G', home:'Belgium',       away:'Egypt',               hs:1, as:1 },
  { group:'G', home:'Iran',          away:'New Zealand',         hs:2, as:2 },
  { group:'H', home:'Spain',         away:'Cape Verde',          hs:0, as:0 },
  { group:'H', home:'Saudi Arabia',  away:'Uruguay',             hs:1, as:1 },
  { group:'I', home:'France',        away:'Senegal',             hs:3, as:1 },
  { group:'I', home:'Norway',        away:'Iraq',                hs:4, as:1 },
  { group:'J', home:'Argentina',     away:'Algeria',             hs:3, as:0 },
  { group:'J', home:'Austria',       away:'Jordan',              hs:3, as:1 },
  // --- Jornada 1, grupos K–L (17/06) — finales verificados (Wikipedia + CBS/Yahoo) ---
  { group:'K', home:'Portugal',   away:'DR Congo',   hs:1, as:1 },
  { group:'K', home:'Uzbekistan', away:'Colombia',   hs:1, as:3 },
  { group:'L', home:'England',    away:'Croatia',    hs:4, as:2 },
  { group:'L', home:'Ghana',      away:'Panama',     hs:1, as:0 },
  // Pendientes al 18/06 (NO finales): jornada 2 en adelante de todos los grupos
  // (los partidos del 18/06 — grupos A/B j2 — aún no estaban terminados al corte).
];

// Devuelve [golesA, golesB] si el partido a–b ya se jugó (en cualquier orden), o null.
function findPlayed(a, b) {
  for (const m of played) {
    if (m.home === a && m.away === b) return [m.hs, m.as];
    if (m.home === b && m.away === a) return [m.as, m.hs];
  }
  return null;
}

export { played, findPlayed };

// Datos de los osu! Panamá Awards 2026.
// Categorías basadas en los osu! CR Awards 2026 (recortadas) + Honorarios; jugadores: top 50 osu!standard Panamá (26 dic 2026).

export const ADMIN_ID = 16535905; // Osakari
export const MAX_PICKS = 3;
export const POINTS = [3, 2, 1]; // 1ª opción = 3 pts, 2ª = 2, 3ª = 1

const c = (name, desc) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, desc });

export const SECTIONS = [
  {
    id: 'skillsets', name: 'Skillsets', sub: 'Habilidades mecánicas y de lectura.',
    groups: [
      { name: 'Aim', cats: [
        c('Jump Aim', 'Saltos amplios y patrones convencionales.'),
        c('Flow Aim', 'Seguimiento fluido de streams y bursts.'),
      ]},
      { name: 'Tapping', cats: [
        c('Raw Speed', 'Velocidad máxima de tapping en streams.'),
        c('Finger Control', 'Control de ritmos irregulares y alternancia de dedos.'),
      ]},
      { name: 'Stamina', cats: [
        c('Stamina', 'Mantener el nivel en streams largos y mapas pesados.'),
      ]},
      { name: 'Technical', cats: [
        c('Tech', 'Resolver patrones técnicos y sliders complejos.'),
        c('Alt', 'Alternar dedos en patrones de ritmo y aim.'),
        c('Gimmick', 'Resolver patrones y mecánicas inusuales.'),
      ]},
      { name: 'Reading', cats: [
        c('Low AR Reading', 'Leer patrones densos a AR bajo.'),
      ]},
    ],
  },
  {
    id: 'mods', name: 'Mods', sub: 'El mejor jugador con cada mod o combinación.',
    groups: [
      { name: 'Mods', cats: [
        c('NM', 'No Mod: juego sin modificadores.'),
        c('HD', 'Hidden.'),
        c('HR', 'Hard Rock.'),
        c('DT', 'Double Time.'),
        c('EZ', 'Easy.'),
        c('HDHR', 'Hidden + Hard Rock.'),
        c('HDDT', 'Hidden + Double Time.'),
        c('EZHD', 'Easy + Hidden.'),
      ]},
    ],
  },
  {
    id: 'player', name: 'Player Awards', sub: 'Logros, progreso y momentos destacados del año.',
    groups: [
      { name: 'Player Awards', cats: [
        c('Player of the Year', 'Jugador más destacado del año.'),
        c('Comeback of the Year', 'Regreso más destacado al juego.'),
        c('Rookie of the Year', 'Jugador nuevo más destacado.'),
      ]},
    ],
  },
  {
    id: 'honor', name: 'Honorarios', optional: true,
    sub: 'Cómo le fue a cada quien en 2026: el año y los momentos, no la mecánica. Son opcionales: puedes saltar las que quieras.',
    groups: [
      { name: 'Honorarios', cats: [
        c('Jugador Revelación', 'Nadie lo tenía en el radar y este año explotó.'),
        { ...c('Mejor Momento del Año', 'El momento (play, torneo o clip) que más se recuerda de 2026. Agrega el link del clip o, si no hay, cuenta cuál fue.'), clips: true, notes: true, noteLabel: '¿Cuál fue el momento? (si no hay clip)', noteTitle: '💬 El momento de', linkKind: 'clip', linkLabel: 'Link del clip (YouTube, Twitch, Medal…)' },
        { ...c('Orgullo de Panamá', 'Quien mejor puso el nombre de Panamá en alto, en torneos, en el rank global o en la comunidad. Puedes contar por qué.'), notes: true, noteLabel: '¿Por qué? Cuéntalo', noteTitle: '🇵🇦 Por qué ganó' },
      ]},
    ],
  },
  {
    id: 'community', name: 'Community', sub: 'Reconocimiento a quienes hacen crecer osu! Panamá.',
    groups: [
      { name: 'Community', cats: [
        c('Best Mentor', 'Quien más ayuda a otros a mejorar.'),
        { ...c('Mejor Mapa Panameño', 'El mejor beatmap hecho por un mapper panameño. Pega el link del mapa.'), kind: 'map' },
      ]},
    ],
  },
  {
    id: 'fun', name: 'For Fun', sub: 'Premios de humor de la comunidad, sin tomárselos demasiado en serio.',
    groups: [
      { name: 'For Fun', cats: [
        c('El Más Larper', 'Habla como top 1 global, juega como… bueno.'),
        c('Experto en Excusas', 'La tableta, el lag, el ping, el sueño: siempre hay una razón.'),
        c('Biggest Yapper', 'Quien más habla de osu!.'),
        c('Choke Machine', 'Quien acumula más chokes.'),
        c('El Más Fantasma', 'Vendedor de humo: promete plays, torneos y mapas que nunca aparecen.'),
      ]},
    ],
  },
];

// [osu! user id, username, pp, accuracy] — rank = posición en la lista
const RAW = [[18962732,"Sirny","13,595","97.93%"],[17545095,"Neocraft","13,071","98.93%"],[18847055,"______________","12,467","99.18%"],[16535905,"Osakari","12,273","98.73%"],[16468187,"aetrno","11,181","97.98%"],[11119101,"IDunotnow","11,165","98.59%"],[13305560,"FRX","10,840","93.64%"],[5136821,"Toua","10,514","98.99%"],[6033536,"Kuribayashi","10,382","98.06%"],[20977823,"Koboss2x","10,229","97.67%"],[15475154,"AlvaroS046","10,229","97.88%"],[6790430,"Bakiii","10,200","98.29%"],[23453797,"CG14","9,837","98.28%"],[20380990,"LI6ARD","9,396","98.99%"],[17089925,"Yelocp","9,122","97.34%"],[15459162,"Shisseki","9,112","99.05%"],[2652469,"El Shaarawy","8,951","98.68%"],[8048323,"ADDION_","8,769","97.85%"],[20999837,"Deafheaven","8,488","96.57%"],[23066239,"mrj_28","8,225","99.23%"],[19488856,"Omuricee","8,181","97.73%"],[9423808,"i3andres","7,993","97.61%"],[15301567,"2oh","7,836","98.46%"],[30263193,"xXplayer20204","7,749","98.50%"],[31827019,"dfa","7,586","98.31%"],[11622298,"ExitNova","7,366","98.21%"],[22831510,"AtaliX_MC","7,111","97.95%"],[18878995,"- Kasane Teto -","7,092","97.84%"],[9679246,"AndresFu","6,972","96.99%"],[13468770,"-Toby","6,754","98.31%"],[19688473,"tntruben","6,633","96.42%"],[18142703,"Crisssssss","6,567","97.13%"],[16820625,"PHURGS","6,563","98.52%"],[14357378,"rgigo","6,460","98.11%"],[4383356,"- S h y r e -","6,451","98.40%"],[11750482,"Nerves Disorder","6,402","98.82%"],[14382493,"Howshi","6,385","98.07%"],[9011501,"Eli Ayase","6,359","97.75%"],[25302674,"asperyfox","6,359","96.77%"],[20069681,"zsml","6,290","94.98%"],[26792039,"Guraniko","6,260","96.61%"],[22132517,"Totyshark","6,157","98.68%"],[19167539,"ako1227","6,104","96.65%"],[22656363,"KiritoEXP","6,086","98.25%"],[25085768,"SuperXoz","6,038","97.00%"],[12351340,"D4rkSlay3r04","5,994","98.73%"],[5598979,"FEFELAND","5,977","99.38%"],[19969423,"55ou11e55","5,848","98.58%"],[37775606,"Nuwi","5,818","96.79%"],[8595574,"Dexty","5,789","98.76%"]];

export const PLAYERS = RAW.map(([id, name, pp, acc], i) => ({ id, name, pp, acc, rank: i + 1 }));

export const ALL_CATS = SECTIONS.flatMap(s => s.groups.flatMap(g => g.cats.map(cat => ({ ...cat, section: s.id, sectionName: s.name, group: g.name }))));

export const avatar = id => `https://a.ppy.sh/${id}`;

// ---------- mapas ----------
// Acepta osu.ppy.sh/beatmapsets/ID, /s/ID, /beatmaps/ID, /b/ID (con o sin https://)
export function parseMapLink(v) {
  if (typeof v !== 'string') return null;
  let s = v.trim();
  if (!s || s.length > 300) return null;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch { return null; }
  if (!/(^|\.)ppy\.sh$/.test(u.hostname)) return null;
  let m;
  if ((m = u.pathname.match(/^\/(?:beatmapsets|s)\/(\d{1,9})/))) return { set: +m[1] };
  if ((m = u.pathname.match(/^\/(?:beatmaps|b)\/(\d{1,10})/))) return { beatmap: +m[1] };
  return null;
}
export const mapCover = id => `https://assets.ppy.sh/beatmaps/${id}/covers/cover@2x.jpg`;
export const mapCard = id => `https://assets.ppy.sh/beatmaps/${id}/covers/list@2x.jpg`;
export const mapPreview = id => `https://b.ppy.sh/preview/${id}.mp3`;
export const mapUrl = id => `https://osu.ppy.sh/beatmapsets/${id}`;

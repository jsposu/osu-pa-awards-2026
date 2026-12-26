// Datos de los osu! Panamá Awards 2026.
// Categorías tomadas de los osu! CR Awards 2026; jugadores: top 50 osu!standard Panamá (26 dic 2026).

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
        c('Speed Aim', 'Apuntar saltos a gran velocidad.'),
        c('Precision Aim', 'Precisión en círculos pequeños y patrones exigentes.'),
        c('Aim Control', 'Control del cursor ante cambios de dirección y spacing.'),
        c('Awkward Aim', 'Saltos y patrones poco convencionales.'),
        c('Slider Aim', 'Seguir sliders complejos con precisión.'),
        c('Unconventional Flow Aim', 'Streams con spacing variable y transiciones incómodas.'),
      ]},
      { name: 'Tapping', cats: [
        c('Raw Speed', 'Velocidad máxima de tapping en streams.'),
        c('Burst Control', 'Control de bursts cortos y sus transiciones.'),
        c('Finger Control', 'Control de ritmos irregulares y alternancia de dedos.'),
        c('High BPM Finger Control', 'Control de ritmos complejos a BPM alto.'),
        c('Accuracy', 'Precisión de timing y estabilidad de accuracy.'),
        c('High BPM Accuracy', 'Accuracy en patrones rápidos.'),
      ]},
      { name: 'Stamina', cats: [
        c('Aim Stamina', 'Mantener el control del cursor durante períodos largos.'),
        c('Stream Stamina', 'Mantener streams largos sin perder control.'),
        c('Speed Stamina', 'Sostener tapping a BPM alto.'),
        c('Marathon', 'Rendimiento en mapas de larga duración.'),
      ]},
      { name: 'Technical', cats: [
        c('Tech', 'Resolver patrones técnicos y sliders complejos.'),
        c('Alt', 'Alternar dedos en patrones de ritmo y aim.'),
        c('Gimmick', 'Resolver patrones y mecánicas inusuales.'),
        c('Old Map Style', 'Adaptación a patrones de mapas antiguos.'),
      ]},
      { name: 'Reading', cats: [
        c('High AR Reading', 'Leer y reaccionar a AR alto.'),
        c('Low AR Reading', 'Leer patrones densos a AR bajo.'),
        c('Slider Reading', 'Interpretar trayectorias de sliders complejos.'),
        c('Memory', 'Recordar patrones con información visual limitada.'),
      ]},
      { name: 'Overall', cats: [
        c('Consistency', 'Mantener un nivel estable de rendimiento.'),
        c('Versatility', 'Rendir bien en distintos skillsets.'),
        c('Sightreading', 'Rendimiento al jugar mapas desconocidos.'),
        c('Pass Ability', 'Superar mapas de dificultad extrema.'),
        c('Best Overall Player', 'El jugador más completo en habilidad general.'),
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
        c('FL', 'Flashlight.'),
        c('HDHR', 'Hidden + Hard Rock.'),
        c('HDDT', 'Hidden + Double Time.'),
        c('EZHD', 'Easy + Hidden.'),
        c('HDDTHR', 'Hidden + Double Time + Hard Rock.'),
        c('HDFL', 'Hidden + Flashlight.'),
      ]},
    ],
  },
  {
    id: 'tournament', name: 'Tournament', sub: 'Rendimiento en slots de torneos. Las definiciones pueden variar según el mappool.',
    groups: [
      { name: 'No Mod', cats: [
        c('NM1 Aim', 'Aim convencional.'),
        c('NM2 Streams', 'Streams y flow aim.'),
        c('NM3 Alt', 'Alternancia de dedos y ritmos rápidos.'),
        c('NM4 Tech', 'Patrones técnicos.'),
        c('NM5 Gimmick/Misc', 'Patrones inusuales o skillsets mixtos.'),
      ]},
      { name: 'Hidden', cats: [
        c('HD1 Conventional', 'Hidden convencional.'),
        c('HD2 Low AR', 'Hidden con AR bajo.'),
        c('HD3 Tech', 'Hidden técnico.'),
      ]},
      { name: 'Hard Rock', cats: [
        c('HR1 Aim', 'Aim con Hard Rock.'),
        c('HR2 Precision', 'Precisión y control con Hard Rock.'),
        c('HR3 Streams', 'Streams con Hard Rock.'),
      ]},
      { name: 'Double Time', cats: [
        c('DT1 Speed Aim', 'Aim rápido con Double Time.'),
        c('DT2 Speed/Streams', 'Tapping rápido y streams con Double Time.'),
        c('DT3 Alt/Tech', 'Patrones alternados o técnicos con Double Time.'),
      ]},
      { name: 'Other', cats: [
        c('FM', 'Free Mod: adaptación a distintas elecciones de mods.'),
        c('TB', 'Tiebreaker: rendimiento en mapas decisivos.'),
        c('Best Tournament Player', 'Mejor rendimiento competitivo general.'),
        c('Best Clutch Player', 'Rendimiento bajo presión en momentos decisivos.'),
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
        c('Most Improved Player', 'Mayor mejora durante el año.'),
        c('Greatest Milestone', 'Logro o meta más memorable.'),
        c('Most Promising Player', 'Jugador con mayor potencial.'),
        c('Most Underrated Player', 'Jugador cuyo nivel merece mayor reconocimiento.'),
        c('Farmer of the Year', 'Jugador destacado por farmear pp.'),
        c('Score of the Year', 'La mejor jugada del año.'),
        c('Choke of the Year', 'La jugada que casi fue histórica.'),
      ]},
    ],
  },
  {
    id: 'honor', name: 'Honorarios', sub: 'Cómo le fue a cada quien en 2026: el año, la dedicación y los momentos. No la mecánica.',
    groups: [
      { name: 'Honorarios', cats: [
        c('Jugador Revelación', 'Nadie lo tenía en el radar y este año explotó.'),
        c('Mayor Salto en el Ranking', 'Quien más subió en el ranking de Panamá durante 2026.'),
        c('Grinder del Año', 'Quien más horas y playcount le metió al año.'),
        c('Jugador Más Dedicado', 'Siempre jugando, siempre aprendiendo, todo el año.'),
        c('Mejor Racha del Año', 'La mejor racha de plays o pp en algún momento del año.'),
        c('Mejor Momento del Año', 'El momento (play, torneo o clip) que más se recuerda de 2026.'),
        c('Orgullo de Panamá', 'Quien mejor puso el nombre de Panamá en alto, en torneos, en el rank global o en la comunidad.'),
        c('Never Give Up', 'El año estuvo difícil y aun así nunca se rindió.'),
      ]},
    ],
  },
  {
    id: 'community', name: 'Community', sub: 'Reconocimiento a quienes hacen crecer osu! Panamá.',
    groups: [
      { name: 'Community', cats: [
        c('Most Influential Player', 'Mayor influencia en la escena nacional.'),
        c('Most Beloved Player', 'Jugador más querido por la comunidad.'),
        c('Best Mentor', 'Quien más ayuda a otros a mejorar.'),
        c('Most Charismatic Player', 'Personalidad más carismática.'),
        c('Best Multi Host', 'Mejor organizador de multis.'),
        c('Best Content Creator', 'Mejor creador de contenido de osu!.'),
        c('Best Mapper', 'Mejor creador de beatmaps.'),
        c('Community MVP', 'Mayor aporte a la comunidad durante el año.'),
        c('Hall of Fame', 'Figura histórica de osu! Panamá.'),
      ]},
    ],
  },
  {
    id: 'fun', name: 'For Fun', sub: 'Premios de humor de la comunidad, sin tomárselos demasiado en serio.',
    groups: [
      { name: 'For Fun', cats: [
        c('One Trick Pony', 'Especialista absoluto en una sola cosa.'),
        c('Choke Machine', 'Quien acumula más chokes.'),
        c('3 AM Farmer', 'Más probable de farmear a las tres de la mañana.'),
        c('Professional Unquitter', 'Más probable de dejar osu! y volver al día siguiente.'),
        c('Chronically Online', 'Más probable de estar siempre online.'),
        c('The Ghost', 'Más probable de desaparecer por meses.'),
        c('Biggest Yapper', 'Quien más habla de osu!.'),
        c('Biggest Rage Quitter', 'Quien más abandona por frustración.'),
        c('Retry Addict', 'Quien más veces reintenta un mapa.'),
        c('The Deranker', 'Quien más evita subir de rango.'),
        c('Settings Engineer', 'Quien más cambia su configuración.'),
        c('El Más Larper', 'Habla como top 1 global, juega como… bueno.'),
        c('Experto en Excusas', 'La tableta, el lag, el ping, el sueño: siempre hay una razón.'),
        c('Main Character', 'Todo el Discord gira alrededor de él.'),
        c('Clip Farmer', 'Vive subiendo clips y pidiendo que los vean.'),
      ]},
    ],
  },
];

// [osu! user id, username, pp, accuracy] — rank = posición en la lista
const RAW = [[18962732,"Sirny","13,595","97.93%"],[17545095,"Neocraft","13,071","98.93%"],[18847055,"______________","12,467","99.18%"],[16535905,"Osakari","12,273","98.73%"],[16468187,"aetrno","11,181","97.98%"],[11119101,"IDunotnow","11,165","98.59%"],[13305560,"FRX","10,840","93.64%"],[5136821,"Toua","10,514","98.99%"],[6033536,"Kuribayashi","10,382","98.06%"],[20977823,"Koboss2x","10,229","97.67%"],[15475154,"AlvaroS046","10,229","97.88%"],[6790430,"Bakiii","10,200","98.29%"],[23453797,"CG14","9,837","98.28%"],[20380990,"LI6ARD","9,396","98.99%"],[17089925,"Yelocp","9,122","97.34%"],[15459162,"Shisseki","9,112","99.05%"],[2652469,"El Shaarawy","8,951","98.68%"],[8048323,"ADDION_","8,769","97.85%"],[20999837,"Deafheaven","8,488","96.57%"],[23066239,"mrj_28","8,225","99.23%"],[19488856,"Omuricee","8,181","97.73%"],[9423808,"i3andres","7,993","97.61%"],[15301567,"2oh","7,836","98.46%"],[30263193,"xXplayer20204","7,749","98.50%"],[31827019,"dfa","7,586","98.31%"],[11622298,"ExitNova","7,366","98.21%"],[22831510,"AtaliX_MC","7,111","97.95%"],[18878995,"- Kasane Teto -","7,092","97.84%"],[9679246,"AndresFu","6,972","96.99%"],[13468770,"-Toby","6,754","98.31%"],[19688473,"tntruben","6,633","96.42%"],[18142703,"Crisssssss","6,567","97.13%"],[16820625,"PHURGS","6,563","98.52%"],[14357378,"rgigo","6,460","98.11%"],[4383356,"- S h y r e -","6,451","98.40%"],[11750482,"Nerves Disorder","6,402","98.82%"],[14382493,"Howshi","6,385","98.07%"],[9011501,"Eli Ayase","6,359","97.75%"],[25302674,"asperyfox","6,359","96.77%"],[20069681,"zsml","6,290","94.98%"],[26792039,"Guraniko","6,260","96.61%"],[22132517,"Totyshark","6,157","98.68%"],[19167539,"ako1227","6,104","96.65%"],[22656363,"KiritoEXP","6,086","98.25%"],[25085768,"SuperXoz","6,038","97.00%"],[12351340,"D4rkSlay3r04","5,994","98.73%"],[5598979,"FEFELAND","5,977","99.38%"],[19969423,"55ou11e55","5,848","98.58%"],[37775606,"Nuwi","5,818","96.79%"],[8595574,"Dexty","5,789","98.76%"]];

export const PLAYERS = RAW.map(([id, name, pp, acc], i) => ({ id, name, pp, acc, rank: i + 1 }));

export const ALL_CATS = SECTIONS.flatMap(s => s.groups.flatMap(g => g.cats.map(cat => ({ ...cat, section: s.id, sectionName: s.name, group: g.name }))));

export const avatar = id => `https://a.ppy.sh/${id}`;

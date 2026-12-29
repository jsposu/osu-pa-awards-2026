export const avatarUrl = id => `https://a.ppy.sh/${id}`;
export const userUrl = id => `https://osu.ppy.sh/users/${id}`;
export const mapCoverUrl = id => `https://assets.ppy.sh/beatmaps/${id}/covers/cover@2x.jpg`;
export const mapCardUrl = id => `https://assets.ppy.sh/beatmaps/${id}/covers/list@2x.jpg`;
export const mapPreviewUrl = id => `https://b.ppy.sh/preview/${id}.mp3`;
export const mapUrl = id => `https://osu.ppy.sh/beatmapsets/${id}`;
export const scoreUrl = id => `https://osu.ppy.sh/scores/${id}`;

export function initials(name = '') {
  const clean = String(name).replace(/[^\p{L}\p{N}]/gu, '');
  if (!clean) {
    return String(name).includes('_') ? '__' : '?';
  }
  return clean.slice(0, 2).toUpperCase();
}

export function safeHref(url) {
  if (typeof url !== 'string') return '#';
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '#';
  } catch {
    return '#';
  }
}

export function isDirectMp4(url) {
  if (typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    return /\.mp4$/i.test(u.pathname);
  } catch {
    return false;
  }
}

export function clipEmbedUrl(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  const h = u.hostname.replace(/^www\.|^m\./, '');
  let m;
  if (h === 'youtu.be') {
    return `https://www.youtube.com/embed/${encodeURIComponent(u.pathname.slice(1))}`;
  }
  if (h === 'youtube.com') {
    const id =
      u.searchParams.get('v') ||
      ((m = u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)) && m[1]);
    if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
  }
  if (h === 'streamable.com' && (m = u.pathname.match(/^\/(?:e\/)?(\w+)/))) {
    return `https://streamable.com/e/${m[1]}`;
  }
  if (h === 'clips.twitch.tv' && (m = u.pathname.match(/^\/([\w-]+)/))) {
    return `https://clips.twitch.tv/embed?clip=${m[1]}&parent=${location.hostname}`;
  }
  if (h === 'twitch.tv' && (m = u.pathname.match(/\/clip\/([\w-]+)/))) {
    return `https://clips.twitch.tv/embed?clip=${m[1]}&parent=${location.hostname}`;
  }
  if (h === 'medal.tv' && (m = u.pathname.match(/\/clips?\/([\w-]+)/))) {
    return `https://medal.tv/clip/${m[1]}`;
  }
  return null;
}

export function formatNumber(n) {
  return new Intl.NumberFormat('es-PA').format(n);
}

export const SECTION_ACCENTS = {
  skillsets: { color: '#ff66aa', soft: 'rgba(255, 102, 170, 0.16)', glow: 'rgba(255, 102, 170, 0.35)', label: 'Capítulo 01' },
  mods: { color: '#6ea2ff', soft: 'rgba(42, 92, 240, 0.18)', glow: 'rgba(42, 92, 240, 0.38)', label: 'Capítulo 02' },
  player: { color: '#ffcc4d', soft: 'rgba(255, 204, 77, 0.16)', glow: 'rgba(255, 204, 77, 0.36)', label: 'Capítulo 03' },
  honor: { color: '#ff5b66', soft: 'rgba(232, 32, 42, 0.16)', glow: 'rgba(232, 32, 42, 0.34)', label: 'Capítulo 04' },
  community: { color: '#4de0a9', soft: 'rgba(53, 212, 154, 0.16)', glow: 'rgba(53, 212, 154, 0.32)', label: 'Capítulo 05' },
  fun: { color: '#c084fc', soft: 'rgba(192, 132, 252, 0.16)', glow: 'rgba(192, 132, 252, 0.34)', label: 'Capítulo 06' },
};

export const APPLE_EASE = [0.16, 1, 0.3, 1];

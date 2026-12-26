# osu! Panamá Awards 2026

Votación por skillset para el top 50 de osu!standard Panamá. Cada jugador entra con su cuenta de osu!, elige hasta 3 jugadores por categoría (1ª = 3 pts, 2ª = 2, 3ª = 1) y envía su voto. Solo la cuenta de **Osakari** (osu! ID `16535905`) puede ver los resultados y abrir la presentación final.

## Páginas

| Ruta | Qué es |
|---|---|
| `/` | Votación (28 categorías en 6 secciones; Honorarios es opcional) |
| `/admin.html` | Panel de Osakari: resultados en vivo, votantes, abrir/cerrar votación, CSV/JSON |
| `/presentacion.html` | Presentación de ganadores (solo Osakari) |
| `/presentacion.html?demo=1` | La misma presentación con votos de ejemplo, para ensayar |

Controles de la presentación: `→`/`Espacio`/clic avanza, `←`/clic derecho retrocede, `F` pantalla completa, `G` índice, `S` sonido.

## Desplegar en Netlify

1. **Netlify**: *Add new site → Import an existing project → GitHub* y elige este repo. No hace falta comando de build (`netlify.toml` ya lo configura).
2. **App OAuth de osu!**: en https://osu.ppy.sh/home/account/edit → *OAuth* → *New OAuth Application*.
   - Callback URL: `https://TU-SITIO.netlify.app/api/auth/callback`
3. **Variables de entorno** en Netlify (*Site configuration → Environment variables*):
   - `OSU_CLIENT_ID` — el Client ID de la app de osu!
   - `OSU_CLIENT_SECRET` — el Client Secret
   - `SESSION_SECRET` — cualquier texto largo y aleatorio (por ejemplo `openssl rand -hex 32`)
   - (opcional) `OSU_REDIRECT_URI` si usas un dominio propio
4. *Deploys → Trigger deploy* para que tome las variables.

Los votos se guardan en Netlify Blobs (incluido gratis, no hay que configurar nada).

## Probar en local

```bash
npm install
node dev/server.mjs
```

Abre http://127.0.0.1:8888. Para simular el login sin osu!: `http://127.0.0.1:8888/dev/login?id=16535905&name=Osakari` (solo existe en el servidor local).

## Datos

- Categorías: una selección de las de los osu! CR Awards 2026 más la sección **Honorarios** (opcional, se puede saltar), en `public/awards.js`. En *Mejor Momento del Año* cada voto puede llevar el link del clip (YouTube, Twitch, Streamable o Medal); el clip más votado del ganador se reproduce en la presentación.
- Jugadores: top 50 osu!standard Panamá al 26 de diciembre de 2026, en `public/awards.js`. Los votantes también pueden escribir el nombre de alguien fuera del top 50.

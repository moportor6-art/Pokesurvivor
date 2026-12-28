(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const QS = new URLSearchParams(location.search);

  // ---------------- idioma (el del juego: localStorage 'ps.lang', como comunidad/) ----------------
  const LANGS = ['es', 'en', 'fr', 'it', 'pt-BR', 'zh-Hans', 'zh-Hant'];
  const LOCALES = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT', 'pt-BR': 'pt-BR', 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW' };
  function normaliza(v) {   // (como js/core/locales.js)
    const s = String(v || '').toLowerCase().replace(/_/g, '-');
    if (!s) return null;
    if (/^zh(-|$)/.test(s)) return s.includes('-hant') || /^zh-(tw|hk|mo)(-|$)/.test(s) ? 'zh-Hant' : 'zh-Hans';
    if (/^pt(-|$)/.test(s)) return 'pt-BR';
    return LANGS.find(id => s === id.toLowerCase() || s.startsWith(id.toLowerCase() + '-')) || null;
  }
  let guardado = '';
  try { guardado = localStorage.getItem('ps.lang') || ''; } catch (e) { /* nada */ }
  const LANG = normaliza(QS.get('lang')) || normaliza(guardado) || normaliza((navigator.languages && navigator.languages[0]) || navigator.language) || 'en';
  const LOC = LOCALES[LANG] || 'en-GB';
  document.documentElement.lang = LANG;
  const TX = window.PSCR_TEXTOS || {};
  const CAPAS = [TX[LANG], LANG !== 'es' ? TX.en : null, TX.es].filter(Boolean);
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
  const HTML = h => ({ __html: String(h) });   // (un argumento de T que ya es HTML nuestro: no se escapa)
  const hay = k => CAPAS.some(c => c[k] != null);
  /** El texto k en el idioma de la página. Los textos son nuestros (pueden llevar <b>); los argumentos ({x}, {y}, {z}, {w}, {v}, {u}) se escapan. */
  function T(k, ...a) {
    let t = k;
    for (const c of CAPAS) if (c[k] != null) { t = c[k]; break; }
    a.forEach((v, i) => { t = t.split('{' + 'xyzwvu'[i] + '}').join(v && v.__html !== undefined ? v.__html : esc(v)); });
    return t;
  }
  /** Con n === 1, la clave «k.1» si existe (el singular). */
  const Tn = (k, n, ...a) => (n === 1 && hay(k + '.1') ? T(k + '.1', ...a) : T(k, ...a));
  /** Para un atributo (title, placeholder…): sin etiquetas. */
  const TA = (k, ...a) => T(k, ...a).replace(/<[^>]*>/g, '').replace(/"/g, '&quot;');
  const num = n => { const v = Math.round(+n || 0); return LANG === 'es' ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : v.toLocaleString(LOC); };
  const dec = (n, d = 1) => (LANG === 'es' ? String(+(+n || 0).toFixed(d)).replace('.', ',') : (+n || 0).toLocaleString(LOC, { maximumFractionDigits: d }));
  const numV = n => (Number.isInteger(+n) ? num(n) : dec(n));
  const x10 = n => '×' + dec(n, 2);
  const DIA = 864e5;
  function fecha(ms) {
    if (!ms) return '';
    const d = new Date(+ms);
    if (LANG === 'es') return `${d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')} ${d.getDate()}-${d.getMonth() + 1}`;
    return d.toLocaleDateString(LOC, { weekday: 'short', day: 'numeric', month: 'short' });
  }
  const hora = ms => new Date(+ms).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
  /** Un día de la semana del programa (hora de España): 14-12. */
  function diaMes(ms) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'numeric' }).formatToParts(new Date(+ms)).map(x => [x.type, x.value]));
    return LANG === 'es' ? `${p.day}-${p.month}` : new Date(+ms).toLocaleDateString(LOC, { timeZone: 'Europe/Madrid', day: 'numeric', month: 'short' });
  }
  function dur(ms) {
    const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
    return d ? T('dur.dh', d, h) : h ? T('dur.hm', h, m % 60) : T('dur.m', m % 60);
  }
  const mmss = s => { s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // ---------------- piezas de dibujo (las del borrador) ----------------
  const ico = (n, s = 24) => `<img src="../assets/pages/icons/${n}.svg" width="${s}" height="${s}" alt="">`;
  const foto = d => `../assets/tienda/fotos-perfil/${Math.max(1, Math.min(1025, Math.round(+d) || 25))}/normal.png`;
  const SVG = {
    tw: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M4.3 3 3 6.4v13.1h4.5V22h2.5l2.4-2.5h3.7L21 14.6V3H4.3zm15.1 10.8-2.8 2.8h-4.5l-2.4 2.4v-2.4H5.9V4.6h13.5v9.2zM16.6 7.9h-1.6v4.6h1.6V7.9zm-4.3 0h-1.6v4.6h1.6V7.9z"/></svg>',
    tk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M16.6 5.8a4.3 4.3 0 0 1-1-2.8h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.3-1.6z"/></svg>',
    yt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9l5.8 3.1-5.8 3.1z"/></svg>'
  };
  const RED = { youtube: 'yt', twitch: 'tw', tiktok: 'tk' };
  const logo = k => `<span class="logo l-${k}">${SVG[k] || ''}</span>`;
  // (17-12, el dueño: «que de foto de perfil salga la del chico, no los Pokémon») La foto de su canal; sin ella, una silueta de su color.
  const COLORES = ['#e8505b', '#4f8cff', '#2bb673', '#f0a31e', '#9b59ff', '#1fb5c9', '#ff7a45', '#d64fa3'];
  const cara = (n, sinFondo) => { let h = 0; for (const ch of String(n || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const c = COLORES[h % COLORES.length];
    return 'data:image/svg+xml,' + encodeURIComponent(sinFondo   // (la del generador de miniaturas: sólo la silueta, para ver dónde irá su foto)
      ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 80" width="320" height="400"><circle cx="32" cy="24" r="14" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 2"/><path d="M5 80c0-17 12-29 27-29s27 12 27 29z" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 2"/></svg>'
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${c}"/><circle cx="32" cy="25" r="12" fill="#fff" fill-opacity=".92"/><path d="M9 64c0-14 10-23 23-23s23 9 23 23z" fill="#fff" fill-opacity=".92"/></svg>`); };
  // Enlaces: sólo https a YouTube, Twitch o TikTok. Imágenes: sólo de sus servidores (lo demás, por nuestro servidor: /creators/cara).
  const HOST_LINK = /^(?:[a-z0-9-]+\.)*(?:youtube\.com|twitch\.tv|tiktok\.com)$/i;
  const HOST_IMG = /^(?:[a-z0-9-]+\.)*(?:ytimg\.com|ggpht\.com|googleusercontent\.com|jtvnw\.net)$/i;
  const urlDe = (u, re) => { try { const x = new URL(String(u || '')); return x.protocol === 'https:' && re.test(x.hostname) && !x.username && !x.password ? x.href : ''; } catch (e) { return ''; } };
  const seguro = u => urlDe(u, HOST_LINK);
  const imgSegura = u => urlDe(u, HOST_IMG);
  const fueraA = (u, html, cls = '') => (seguro(u) ? `<a class="${cls}" href="${esc(seguro(u))}" target="_blank" rel="noopener noreferrer">${html}</a>` : `<span class="${cls}">${html}</span>`);
  /** La foto de un creador (Cre): la de su canal si es de sus servidores; si no, la que guarda el nuestro; sin foto, la silueta. */
  const fotoCre = c => (!c ? cara('') : imgSegura(c.foto) || (c.foto && c.codigo ? servidor() + '/creators/cara/' + encodeURIComponent(c.codigo) : cara(c.nombre || c.codigo)));
  const imgCre = (c, cls = 'cara') => `<img class="${cls}" src="${esc(fotoCre(c))}" data-n="${esc(c && (c.nombre || c.codigo))}" alt="" loading="lazy">`;
  const logosCre = c => [...new Set((c && c.canales || []).map(x => RED[x.red]).filter(Boolean))].map(logo).join('');
  const tierN = t => Math.min(3, Math.max(1, Math.round(+t) || 1));
  // (17-12, el dueño: «que los códigos estén borrosos y si das clic los copies») Para que no se vean en pantalla en un directo.
  const codTap = (c, extra = '') => `<span class="cod mono tapado${extra}" data-copiar="${esc(c)}" role="button" tabindex="0" title="${TA('gen.pulsaCopiar')}">${esc(c)}</span>`;
  const PULSA = () => `<small class="pulsa">${T('gen.pulsaCopiar')}</small>`;
  // (18-12-2026, el dueño: «todo es monótono, aburrido e igual») Cada apartado con su color, según su icono (creators.css --ac).
  const ACC = { flag: '#ff8a5c', closet: '#ff9fd8', heart: '#ff6fa8', stream: '#a970ff', trophy: '#ffa63d', friends: '#4fd8ff', user: '#4fd8ff', star: '#ffd23f',
    cards: '#5fe08a', book: '#7fb2ff', shop: '#3fe0c5', ticket10: '#ff7fd0', up: '#5fe08a', gear: '#b9cbf0', coin: '#ffd23f', crown: '#ffd23f',
    clock: '#4fd8ff', medal2: '#ffa63d', medal3: '#ffa63d', save: '#7fb2ff', fist: '#ff7a5c', dice: '#c47bff', bag: '#3fe0c5', egg: '#ffe37a' };
  const acc = icon => ACC[icon] || '#7fb2ff';
  const box = (id, icon, titulo, cuerpo, extra = '') => `<section class="box" style="--ac:${acc(icon)}"${id ? ` id="${id}"` : ''}><div class="box-h"><h2>${icon ? `<span class="ic">${ico(icon)}</span>` : ''} ${titulo}</h2>${extra}</div>${cuerpo}</section>`;
  const prox = (id, icon, titulo, txt) => box(id, icon, `${titulo} <span class="chip prox-c">${T('gen.prox')}</span>`, `<p class="sub">${txt}</p>`).replace('class="box"', 'class="box prox"');
  const premioChips = p => (p ? `<div class="premio-l"><span class="chip">${ico('coin', 16)} ${T('gen.monedas', num(p.c))}</span>${p.t10 ? `<span class="chip">${ico('ticket10', 16)} ${T('gen.tickets', num(p.t10))}</span>` : ''}</div>` : '');
  const premioTxt = (c, t10) => T('gen.premio', num(c), num(t10));
  const barra = (v, n, oro) => `<div class="barra${oro ? ' oro' : ''}"><i style="width:${Math.min(100, n > 0 ? v / n * 100 : 0).toFixed(1)}%"></i></div>`;
  // Lo que no es de tu tier se ve, pero tapado con cadenas en X; al pulsarlo, a «Cómo subir de tier».
  const lock = (n, html, mini) => (S.yo && S.yo.tier >= n ? html
    : `<div class="lock${mini ? ' mini' : ''}"><div class="lock-in" aria-hidden="true" inert>${html}</div>
        <button class="lock-x" data-subir="1" aria-label="${TA('lock.aria', n)}"><i class="cad a"></i><i class="cad b"></i>
        <span class="lock-c"><span class="candado">🔒</span><b>${T('lock.t', HTML(`<span class="tierb t${n}">${T('tier.n', n)}</span>`))}</b><span class="btn small gold">${T('lock.subir')}</span></span></button></div>`);
  // Lo que se desbloquea con miembros en su comunidad (como el candado de los tiers, pero lleva a «Crecer»).
  const miembros = () => (S.yo && S.yo.comunidad ? +S.yo.comunidad.miembros || 0 : 0);
  const lockM = (n, html) => (miembros() >= n ? html
    : `<div class="lock"><div class="lock-in" aria-hidden="true" inert>${html}</div>
        <button class="lock-x" data-sec="crecer" aria-label="${TA('lockm.t', num(n))}"><i class="cad a"></i><i class="cad b"></i>
        <span class="lock-c"><span class="candado">🔒</span><b>${T('lockm.t', num(n))}</b><small>${T('lockm.tienes', num(miembros()))}</small><span class="btn small gold">${T('lockm.mas')}</span></span></button></div>`);
  const cargando = () => `<section class="box"><p class="sub">${T('gen.cargando')}</p></section>`;
  const errorBox = (txt, que) => `<section class="box err-box"><div class="estado"><span class="reloj">⚠️</span><div><h2>${txt}</h2>
    <p class="sub" style="margin:0">${T('err.reintenta')}</p></div></div><div class="row end"><button class="btn gold" data-act="reintentar" data-que="${que}">${T('gen.reintentar')}</button></div></section>`;
  /*
   * Lo que dice el contrato pero GET /creators/reglas no manda (si algún día lo manda, se usa lo suyo): los vídeos y Shorts que dan
   * puntos cada día, los miembros para los diseños dorado y de Arceus, los códigos de sorteo gratis del Tier 3 y los días que dura
   * cada código de la semana (éste sí lo manda GET /creators/yo, pero el visitante no lo tiene) y las misiones que tiene que tener
   * hechas una semana para contar en el requisito de tier (las del 2.º código).
   */
  const DEF = { alDia: 2, oro: 500, arceus: 1000, sorteosT3: 3, dias: 7, misSem: 4 };
  /** Una cifra de GET /creators/reglas (con lo de DEF si aún no ha llegado o el servidor no la manda). */
  const RG = {
    alDia: () => { const P = (S.reglas && S.reglas.puntos) || {}; return P.alDia || P.diaMax || DEF.alDia; },
    oro: () => ((S.reglas && S.reglas.estilo) || {}).oro || DEF.oro,
    arceus: () => ((S.reglas && S.reglas.estilo) || {}).arceus || DEF.arceus,
    sorteosT3: () => ((S.reglas && S.reglas.sorteo) || {}).t3 || DEF.sorteosT3,
    dias: () => (S.reglas && S.reglas.dias) || (S.yo && S.yo.dias) || DEF.dias,
    misSem: () => (((S.reglas && S.reglas.codigos) || [])[1] || {}).misiones || DEF.misSem,
    bono: () => ((S.reglas && S.reglas.torneo) || {}).bono || 1.5,
    // (19-12-2026) Los premios de los torneos de un Tier 3 (creadores.mjs TORNEO.t3) y las cajas de la tienda de cada tier (TIENDA lim.tier).
    t3: () => ((S.reglas && S.reglas.torneo) || {}).t3 || 1.5,
    sorteoN: n => { const it = ((S.reglas && S.reglas.tienda) || []).find(x => x.k === 'sorteo'), l = it && it.lim;
      return l ? (l.tier && l.tier[n]) || l.n : n === 1 ? 1 : 2; }
  };
  const regla = (k, d) => (S.reglas && S.reglas[k] != null ? S.reglas[k] : d);

  // ---------------- la dirección del servidor (como comunidad/comunidad.js) ----------------
  /*
   * Normalmente ice.pokesurvivor.com (detrás de Cloudflare). En España algunas compañías bloquean IPs de Cloudflare durante el
   * fútbol (LaLiga) y no llega nada: entonces directo.pokesurvivor.com:8443 durante 3 h, con la misma marca que el juego (es la
   * misma web): si el juego ya se cambió, esta página también, y al revés.
   */
  const CF = 'https://ice.pokesurvivor.com', DIR = 'https://directo.pokesurvivor.com:8443', KEY = 'ps_directo', TTL = 3 * 3600e3;
  const API_LOCAL = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(QS.get('api') || '') ? QS.get('api') : location.origin;
  let hasta = 0, probando = null;
  try { hasta = +localStorage.getItem(KEY) || 0; } catch (e) { /* nada */ }
  const directo = () => hasta > Date.now();
  const raiz = () => (LOCAL ? API_LOCAL : directo() ? DIR : CF);
  const servidor = () => raiz() + '/v1/d';
  function fijar(d) {
    hasta = d ? Date.now() + TTL : 0;
    try { if (d) localStorage.setItem(KEY, String(hasta)); else localStorage.removeItem(KEY); } catch (e) { /* nada */ }
  }
  /** ¿Responde esa dirección? (El interruptor de mantenimiento: pequeño y sin sesión.) */
  function responde(base, ms) {
    const ctl = new AbortController(), stop = setTimeout(() => ctl.abort(), ms);
    return fetch(base + '/mantenimiento.json', { cache: 'no-store', credentials: 'omit', signal: ctl.signal })
      .then(r => r.ok, () => false).then(ok => { clearTimeout(stop); return ok; });
  }
  /** Tras un fallo de red: si la otra dirección responde, se pasa a ella. → true si ha cambiado. */
  function cambiar() {
    if (LOCAL) return Promise.resolve(false);
    if (!probando) {
      const d = !directo();
      probando = responde(d ? DIR : CF, 5000).then(ok => { probando = null; if (ok) fijar(d); return ok; });
    }
    return probando;
  }
  const red = LOCAL ? Promise.resolve() : responde(directo() ? DIR : CF, 4000).then(ok => ok || cambiar()).catch(() => {});

  // ---------------- la sesión: Firebase (la del juego) o, en este ordenador, cuentas de prueba ----------------
  const CUENTAS_PRUEBA = [['test:PruebaNavidad1', 'Cuenta 1 (admin)'], ['test:PruebaNavidad2', 'Cuenta 2'], ['test:PruebaNavidad3', 'Cuenta 3'],
    ['test:PruebaNavidad4', 'Cuenta 4'], ['test:CreadorPrueba01', 'Creador de prueba'], ['', 'Sin cuenta']];
  const TEST_TOKEN = (() => {
    if (!LOCAL) return '';
    const q = QS.get('token');
    if (q !== null && /^(test:[A-Za-z0-9]{6,64})?$/.test(q)) return q;
    let s = null;
    try { s = localStorage.getItem('pscr.prueba'); } catch (e) { /* nada */ }
    return s !== null && /^(test:[A-Za-z0-9]{6,64})?$/.test(s) ? s : CUENTAS_PRUEBA[0][0];
  })();
  const FB = { apiKey: 'AIzaSyB1LpJcsnT7gj7c8cpRMGjhswLPr8-dnBw', authDomain: 'pokesurvivor-free.firebaseapp.com', projectId: 'pokesurvivor-free',
    storageBucket: 'pokesurvivor-free.firebasestorage.app', messagingSenderId: '798271504277', appId: '1:798271504277:web:dcac4409f969239e87009c' };
  const SDK = 'https://www.gstatic.com/firebasejs/13.0.0/';
  const NAME_DOMAIN = 'jugadores.pokesurvivor.net';
  const cargarScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  let fbCarga = null;
  function fbInit() {
    if (fbCarga) return fbCarga;
    return (fbCarga = (async () => {
      await Promise.all([cargarScript(SDK + 'firebase-app-compat.js'), cargarScript(SDK + 'firebase-auth-compat.js')]);
      if (!window.firebase.apps.length) window.firebase.initializeApp(FB);
      S.fb = window.firebase;
      await S.fb.auth().setPersistence(S.fb.auth.Auth.Persistence.LOCAL);
      return S.fb;
    })().catch(e => { fbCarga = null; throw e; }));
  }

  // ---------------- estado ----------------
  const S = {
    sesion: 'cargando',     // cargando · fuera · anon (invitado del juego) · dentro
    fb: null, user: null,
    reglas: null, pub: null, yo: null, mias: null, errPub: null, errYo: null, errMias: null,
    perfil: null,           // { codigo, data | err, cargando }
    ov: null,               // lo del overlay (GET /creators/overlay/<clave>), para las vistas previas de Herramientas
    meta: null, nombres: null,
    busq: { q: '', lista: null, err: null }, buscar: '',
    yt: null, ytCanal: '', twPrueba: '', twPendiente: '', avisoInicio: '',
    texto: '', elegido: '', libre: null, repedir: false, torNuevo: false, torCrit: 'tiempo', torClave: '',
    compras: {}, videoSel: '', escTab: 'todos', metaTab: 'semana_s', pantSel: 'empieza',
    estilo: null, conf: null, confAt: 0, despues: null
  };
  const ahora = () => Date.now();
  const miaDe = cod => (S.mias && S.mias.lista || []).find(c => c.codigo === cod) || null;
  const unidas = () => (S.mias && S.mias.lista || []).filter(c => c.unido !== false);
  const maxCom = () => (S.mias && S.mias.max) || (S.reglas && S.reglas.jugador && S.reglas.jugador.maxCom) || 3;
  const lleno = () => unidas().length >= maxCom();
  const directoDe = cod => (S.pub && S.pub.directo || []).find(d => d.codigo === cod) || null;
  /** El nombre de un jugador (puede llegar vacío: entonces «Jugador»). */
  const jn = x => (x && x.nombre ? esc(x.nombre) : T('gen.jugador'));
  const miCodigo = () => (S.yo && S.yo.comunidad ? S.yo.comunidad.codigo : '');

  // ---------------- red ----------------
  async function token(refresh) {
    if (LOCAL) return TEST_TOKEN;
    if (!S.user || S.user.isAnonymous) return '';
    try { return await S.user.getIdToken(refresh); } catch (e) { return ''; }
  }
  class ApiError extends Error { constructor(code, body) { super((body && body.error) || 'error'); this.code = code; this.body = body || {}; } }
  /*
   * Una llamada al servidor. Lo público (reglas, publico, perfil, buscar, overlay) va sin cuenta. Tras un fallo de red sólo se repiten
   * solas las lecturas en la otra dirección; lo que cambia algo no, para no hacerlo dos veces (al volver a darle, ya va por la nueva).
   */
  async function api(method, path, body, { cuenta = true, refresh = false, otraRed = false } = {}) {
    await red;
    const headers = {};
    const tk = cuenta ? await token(refresh) : '';
    if (tk) headers.authorization = 'Bearer ' + tk;
    let payload;
    if (body !== undefined) { headers['content-type'] = 'application/json'; payload = JSON.stringify(body); }
    let r;
    try { r = await fetch(servidor() + path, { method, headers, body: payload, credentials: 'omit', cache: 'no-store' }); }
    catch (e) {
      if (!otraRed && await cambiar() && method === 'GET') return api(method, path, body, { cuenta, refresh, otraRed: true });
      throw new ApiError(0, { error: 'red' });
    }
    let data = null;
    try { data = await r.json(); } catch (e) { /* nada */ }
    if (r.status === 401 && tk && !refresh && !LOCAL) return api(method, path, body, { cuenta, refresh: true, otraRed });
    if (!r.ok) throw new ApiError(r.status, data);
    return data || {};
  }
  const get = (p, cuenta = true) => api('GET', p, undefined, { cuenta });
  const post = (p, b = {}) => api('POST', p, b);
  /** El mensaje de un fallo, en su idioma (ctx: para las claves que cambian según dónde, como «ya» o «espera»). */
  function errTxt(e, ctx) {
    const k = e && e.body && typeof e.body.error === 'string' ? e.body.error : '';
    if (!e || e.code === 0) return T('err.red');
    if (e.code === 429) return T('err.rate');
    if (k && ctx && hay(`err.${ctx}.${k}`)) return T(`err.${ctx}.${k}`, e.body.desde ? fecha(e.body.desde) : '', e.body.faltan || '');
    if (k && hay('err.' + k)) return T('err.' + k, e.body.desde ? fecha(e.body.desde) : '', e.body.faltan || '');
    if (e.code === 404) return T('err.noListo');
    if (e.code >= 500) return T('err.servidor');
    return T('err.generico');
  }

  // ---------------- cargar ----------------
  const leer = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const guardar = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* nada */ } };
  let reintentoPub = 0;
  async function cargarPublico() {
    const [rg, pb] = await Promise.allSettled([get('/creators/reglas', false), get('/creators/publico', false)]);
    if (rg.status === 'fulfilled' && rg.value && rg.value.tiers) { S.reglas = rg.value; guardar('pscr.reglas', S.reglas); S.errPub = null; }
    else if (!S.reglas) S.errPub = rg.reason || new ApiError(500, {});
    if (pb.status === 'fulfilled') S.pub = pb.value;
    else if (!S.pub) S.pub = { directo: [], destacados: [], semana: null, torneos: [], recomendados: [], top: [], falla: true };
    // (Si algo falla, se vuelve a probar solo cada 20 s, sin que haga falta recargar.)
    clearTimeout(reintentoPub);
    if (rg.status !== 'fulfilled' || pb.status !== 'fulfilled') reintentoPub = setTimeout(() => cargarPublico().then(repintarSuave), 20000);
  }
  async function cargarMio() {
    if (S.sesion !== 'dentro') { S.yo = null; S.mias = null; return; }
    const [y, m] = await Promise.allSettled([get('/creators/yo'), get('/creators/mias')]);
    if (y.status === 'fulfilled') { S.yo = y.value; S.errYo = null; } else { S.errYo = y.reason; if (!S.yo) S.yo = null; }
    if (m.status === 'fulfilled') { S.mias = m.value; S.errMias = null; } else S.errMias = m.reason;
    if (S.yo && S.yo.comunidad && !S.estilo) S.estilo = { c1: '#ffd23f', c2: '#4f8cff', dex: 448, dis: '', ...(S.yo.comunidad.estilo || {}) };
    if (S.twPendiente) twitchMandar();
  }
  async function cargarPerfil(cod) {
    if (S.perfil && S.perfil.codigo === cod && S.perfil.cargando) return;
    const viejo = S.perfil && S.perfil.codigo === cod ? S.perfil : null;
    S.perfil = { codigo: cod, data: viejo && viejo.data, cargando: !viejo || !viejo.data };
    try { S.perfil = { codigo: cod, data: await get('/creators/perfil/' + encodeURIComponent(cod), false) }; }
    catch (e) { S.perfil = { codigo: cod, err: e, data: viejo && viejo.data }; }
  }
  async function cargarOv() {
    const k = S.yo && S.yo.comunidad && S.yo.comunidad.overlay;
    if (!k) return;
    try { S.ov = { k, data: await get('/creators/overlay/' + encodeURIComponent(k), false) }; } catch (e) { S.ov = { k, err: e }; }
  }
  async function cargarMeta() {
    S.meta = { cargando: true };
    try { S.meta = { data: await get('/creators/meta') }; } catch (e) { S.meta = { err: e }; }
    if (!S.nombres) {
      try {
        const d = await (await fetch('../comunidad/datos.json')).json();
        S.nombres = new Map((d.dex || []).map(x => [x[0], LANG === 'es' ? x[2] : x[3] || x[2]]));
      } catch (e) { S.nombres = new Map(); }
    }
  }
  const recargarMio = async () => { await cargarMio(); repintar(); };

  // ---------------- rutas ----------------
  const SECS = [['semana', 'flag'], ['crecer', 'up'], ['herr', 'gear'], ['comu', 'friends'], ['tienda', 'shop'], ['prog', 'book']];
  function ruta() {
    const p = location.hash.replace(/^#\/?/, '').split('?')[0];
    const m = /^c\/([A-Za-z0-9]{3,12})$/.exec(p);
    if (m) return { v: 'perfil', codigo: m[1].toUpperCase() };
    if (p === 'comunidades') return { v: 'comunidades' };
    if (p === 'entrar') return { v: 'entrar' };
    return { v: 'programa', sec: SECS.some(s => s[0] === p) ? p : 'semana' };
  }
  function vistaPrograma() {
    if (S.sesion === 'cargando') return 'cargando';
    if (S.sesion !== 'dentro') return 'visitante';
    if (!S.yo) return S.errYo ? 'error' : 'cargando';
    const y = S.yo, s = y.solicitud;
    if (y.tier > 0) return y.comunidad ? 'panel' : s && s.estado === 'aprobada' ? 'aprobado' : 'dado';
    if (s && s.estado === 'pendiente') return 'revision';
    if (s && s.estado === 'rechazada' && !(S.repedir && (!s.desde || s.desde <= ahora()))) return 'rechazada';
    return 'sincanal';
  }
  function ir(hash, despues) {
    S.despues = despues || null;
    if (location.hash === hash) { pintar(); const f = S.despues; S.despues = null; if (f) f(); else scrollTo(0, 0); }
    else location.hash = hash;
  }
  const bajarA = sel => { const el = $(sel); if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - 120); };

  // ================= piezas de siempre =================
  /** Lo que hay que hacer para el Tier n (de GET /creators/reglas: tiers). */
  const cuandoTier = n => { const q = (S.reglas.tiers || {})[n] || {};
    return T('tier.' + n + '.cuando', numV(q.v), num(q.vis), num(q.dir), num(q.dir * 2), num(q.sem), num(RG.misSem())); };
  const espMin = () => num(Math.round((((S.reglas && S.reglas.torneo) || {}).espera || 120) / 60));
  function tiersHtml(yo) {
    const R = S.reglas, u = R.usos || {};
    const L = [
      { n: 1, cuando: T('tier.1.cuando'), da: [T('tier.1.da.1'), T('tier.1.da.2'), T('tier.1.da.3'), T('tier.1.da.4'), T('tier.1.da.5'), T('tier.1.da.6', num(RG.sorteoN(1)))] },
      { n: 2, cuando: cuandoTier(2),
        da: [T('tier.2.da.1'), T('tier.2.da.2', num(u[2]), num(RG.dias())), T('tier.2.da.3'), T('tier.2.da.4'), T('tier.2.da.5'), T('tier.2.da.6'), T('tier.2.da.7', num(RG.sorteoN(2)))] },
      { n: 3, cuando: cuandoTier(3),
        da: [T('tier.3.da.1'), T('tier.3.da.2', num(u[3])), T('tier.3.da.3', num(RG.sorteosT3())), T('tier.3.da.4'), T('tier.3.da.5'), T('tier.3.da.6', HTML(`<span class="chip prox-c">${T('gen.prox')}</span>`)), T('tier.3.da.7', x10(RG.t3())), T('tier.3.da.8'), T('tier.3.da.9')] }
    ];
    return box('tiers', 'star', T('tier.titulo'), `<div class="tiers">${L.map(t => `<div class="tier-c t${t.n}${yo === t.n ? ' yo' : ''}">${yo === t.n ? `<span class="tu">${T('tier.tu')}</span>` : ''}
        <span class="tierb t${t.n}">${T('tier.n', t.n)}</span><p class="cuando">${t.cuando}</p>
        <ul>${t.da.map((d, i) => `<li${t.n > 1 && i > 0 ? ' class="mas"' : ''}>${d}</li>`).join('')}</ul></div>`).join('')}</div>
      <p class="note">${T('tier.bajar')} ${T('tier.partidas')}</p>`);
  }

  function canalUrl(c) {
    if (c.red === 'twitch' && /^[a-z0-9_]{1,25}$/i.test(c.login || '')) return 'https://www.twitch.tv/' + c.login;
    if (c.red === 'youtube') return /^@[\w.-]{1,100}$/.test(c.login || '') ? 'https://www.youtube.com/' + c.login : /^UC[\w-]{22}$/.test(c.canal_id || '') ? 'https://www.youtube.com/channel/' + c.canal_id : '';
    if (c.red === 'tiktok' && /^[\w.]{1,40}$/.test((c.login || '').replace(/^@/, ''))) return 'https://www.tiktok.com/@' + c.login.replace(/^@/, '');
    return '';
  }
  const canalTxt = c => (c.red === 'twitch' ? 'twitch.tv/' + (c.login || c.nombre) : c.red === 'tiktok' ? '@' + String(c.login || c.nombre).replace(/^@/, '') : c.login || c.nombre);
  const canalFila = (c, conQuitar) => `<span class="canal ${RED[c.red] || ''}">${logo(RED[c.red] || 'yt')} ${fueraA(canalUrl(c), esc(canalTxt(c)))}
    ${c.seguidores != null ? `<small>· ${Tn(c.red === 'youtube' ? 'gen.subs' : 'gen.seguidores', c.seguidores, num(c.seguidores))}</small>` : ''}
    ${conQuitar ? `<button class="btn tiny ${S.conf === 'quitar:' + c.red ? 'rojo' : 'ghost'}" data-act="quitar-canal" data-red="${esc(c.red)}">${S.conf === 'quitar:' + c.red ? T('vinc.quitar.seguro') : T('vinc.quitar')}</button>` : ''}</span>`;
  const canalesYo = conQuitar => (S.yo.canales || []).map(c => canalFila(c, conQuitar)).join('');
  const fotoYo = () => { const c = (S.yo && S.yo.canales || []).find(x => imgSegura(x.foto)); return c ? imgSegura(c.foto) : cara(nombreYo()); };
  const nombreYo = () => (S.yo ? ((S.yo.canales || [])[0] || {}).nombre || S.yo.nombre || '' : '');
  const yoCre = () => ({ codigo: miCodigo(), nombre: nombreYo(), foto: ((S.yo.canales || []).find(x => x.foto) || {}).foto || '', tier: S.yo.tier,
    miembros: miembros(), canales: (S.yo.canales || []).map(c => ({ red: c.red, url: canalUrl(c), nombre: c.nombre })) });

  function cabecera() {
    const y = S.yo, tier = y.tier, s = y.semana || {}, fin = +s.acaba || 0, P = y.puntos || {}, vivo = directoDe(miCodigo()), B = regla('bienvenida', null);
    const bien = P.bienvenidaHasta && P.bienvenidaHasta > ahora() && B ? `<span class="chip on">${T('cab.bienvenida', x10(B.mult), fecha(P.bienvenidaHasta))}</span>` : '';
    return `<section class="box cr-cab t${tierN(tier)}"><div class="yo-cab">
      <img class="av cara" src="${esc(fotoYo())}" data-n="${esc(nombreYo())}" alt="">
      <div class="q"><h1>${esc(nombreYo() || miCodigo())}</h1>
        <div class="row" style="margin:0 0 8px"><span class="tierb t${tierN(tier)}">${T('tier.creador', tierN(tier))}</span><a class="chip" href="#/c/${esc(miCodigo())}">${T('cab.tuPagina')}</a>${bien}</div>
        <div class="canales">${canalesYo(false)}</div>
        ${(y.canales || []).length < 2 ? `<button class="btn tiny ghost" data-sec="prog" data-ancla="canales">${T('cab.conectar')}</button>` : ''}</div>
      ${fin ? `<div class="semana">${T('cab.semana', diaMes(fin - 7 * DIA), diaMes(fin - 1))}<b>${T('cab.acaba', dur(fin - ahora()))}</b>${T('cab.vuelven')}
        <div style="margin-top:10px">${vivo ? `<span class="envivo quieto">${T('gen.envivo')}</span>` : ''}</div>
        <small>${vivo ? T('cab.vivo.si') : T('cab.vivo.no')}</small></div>` : ''}
    </div></section>${y.progreso && y.progreso.aviso ? `<section class="box aviso-baja"><b>⚠️ ${T('cab.aviso.t')}</b><p class="sub" style="margin:4px 0 0">${T('cab.aviso.d', tierN(tier), fecha(y.progreso.aviso), Math.max(1, tierN(tier) - 1))}</p></section>` : ''}`;
  }
  const tabs = sec => `<nav class="crtabs" aria-label="${TA('sec.aria')}">${SECS.map(([k, i]) => `<button class="crtab${k === sec ? ' on' : ''}" data-sec="${k}">${ico(i, 20)} ${T('sec.' + k)}</button>`).join('')}</nav>`;

  function misiones() {
    const y = S.yo, tier = tierN(y.tier), s = y.semana || {}, L = s.misiones || [], pm = (S.reglas.ptsMision || {})[tier] || 0;
    const hechas = L.filter(m => m.hecho >= m.n).length, C = s.codigos || [];
    const cods = tier >= 2 && C.length >= 2 ? T('mis.sub.cod', C[0].misiones, C[1].misiones) : T('mis.sub.t1');
    return box('', 'flag', `${T('mis.t')} <span class="n">${T('gen.deN', hechas, L.length)}</span>`,
      `<p class="sub">${T('mis.sub', pm)} ${cods} ${T('mis.sub.vuelven')}</p>` + (L.length ? L.map(m => {
        const v = Math.min(m.hecho || 0, m.n), ok = v >= m.n;
        return `<div class="mis${ok ? ' hecha' : ''}"><span class="mi">${ico(MIS_ICO[m.id] || 'flag', 30)}</span>
          <div class="grow"><b>${Tn('mis.' + m.id, m.n, num(m.n))}</b>${barra(v, m.n, ok)}</div>
          <span class="cuenta">${ok ? '✔ ' : ''}${num(v)} / ${num(m.n)}</span></div>`;
      }).join('') : `<p class="note">${T('mis.nada')}</p>`));
  }
  const MIS_ICO = { videos: 'stream', directos: 'stream', cortos: 'stream', visitas: 'friends', megusta: 'heart', enlace: 'ticket10' };

  function codigos() {
    const y = S.yo, tier = y.tier, s = y.semana || {}, C = s.codigos || [], premio = premioChips(y.premio || S.reglas.premio);
    const card = c => {
      if (c.code) return `<div class="code-c tiene"><div class="t">${T('cod.tiene', c.n)}</div>${codTap(c.code)}${PULSA()}
        <div class="uso">${T('cod.usos', num(c.usos || 0), num(c.max || y.usos))}${c.hasta ? ' · ' + T('cod.caduca', fecha(c.hasta)) : ''}</div>${premio}</div>`;
      if (c.listo) return `<div class="code-c listo"><div class="t">${T('cod.listo', c.n)}</div><div class="cand">🎁</div>
        <div class="row" style="justify-content:center"><button class="btn gold" data-act="recoger" data-n="${+c.n}">${T('cod.recoger')}</button></div>
        <div class="uso">${T('cod.dura', num(y.usos), num(y.dias))}</div>${premio}</div>`;
      const f = Math.max(1, (c.misiones || 0) - (s.hechas || 0));
      return `<div class="code-c"><div class="t">${T('cod.n', c.n)}</div><div class="cand">🔒</div><div class="uso">${Tn('cod.faltan', f, f)}</div>${premio}</div>`;
    };
    const lista = C.length ? C : [{ n: 1 }, { n: 2 }];
    const cuerpo = `<p class="sub">${T('cod.sub', num(y.tope || S.reglas.tope || 3))}</p>
      <div class="codes">${tier >= 2 ? lista.map(card).join('') : lista.map(c => `<div class="code-c"><div class="t">${T('cod.n', c.n)}</div><div class="cand">🔒</div>${premio}</div>`).join('')}</div>
      ${tier === 2 ? lock(3, `<div class="code-c nombre"><div class="t">${T('cod.nombre')}</div><span class="cod mono">${esc(miCodigo())}-XXXX</span></div>`, true) : ''}`;
    return lock(2, box('', 'ticket10', T('cod.t'), cuerpo));
  }

  function reqFilas() {
    const y = S.yo, P = y.progreso || {}, sig = P.sigue && P.sigue.req ? P.sigue.req : null;
    const obj = sig || (S.reglas.tiers || {})[Math.max(2, tierN(y.tier))];
    if (!obj) return '';
    const fila = (t, v, de, fmt, i) => { const ok = v >= de;
      return `<div class="mis${ok ? ' hecha' : ''}"><span class="mi">${ico(i, 28)}</span><div class="grow"><b>${t}</b>${barra(v, de, ok)}</div><span class="cuenta">${fmt(v)} / ${fmt(de)}</span></div>`; };
    const dir = +P.dir || 0, cortos = +P.cortos || 0;
    return fila(T('req.videos'), +P.v || 0, obj.v, numV, 'stream') + fila(T('req.visitas'), +P.vis || 0, obj.vis, num, 'friends')
      + (dir >= obj.dir || cortos < obj.dir * 2 ? fila(T('req.directos', num(obj.dir * 2)), dir, obj.dir, num, 'stream') : fila(T('req.cortos', num(obj.dir)), cortos, obj.dir * 2, num, 'stream'))
      + fila(T('req.semanas'), +P.sem || 0, obj.sem, num, 'flag');
  }
  function tierMini() {
    const P = S.yo.progreso || {}, sig = P.sigue && P.sigue.tier;
    return box('', 'up', `${sig ? T('req.camino', HTML(`<span class="tierb t${sig}">${T('tier.n', sig)}</span>`)) : T('req.sigues', HTML(`<span class="tierb t${tierN(S.yo.tier)}">${T('tier.n', tierN(S.yo.tier))}</span>`))} <span class="n">${T('req.30')}</span>`,
      `${reqFilas()}<p class="sub">${sig ? T('req.subes') : T('req.mantente')}</p>
      <div class="row end"><button class="btn small" data-subir="1">${T('lock.subir')}</button></div>`);
  }
  function saldoMini() {
    const P = S.yo.puntos || {};
    return box('', 'shop', T('pts.tus'), `<div class="pts-big"><b>${num(P.saldo)}</b><small>${T('pts.paraGastar')} · ${T('pts.semana', num(P.semana))}</small></div>
      <p class="sub">${T('pts.desbloquea')}</p>
      <div class="row end"><button class="btn small gold" data-sec="tienda">${T('pts.irTienda')}</button></div>`);
  }
  function subirBox() {
    const R = S.reglas, tier = tierN(S.yo.tier), P = S.yo.progreso || {};
    const esc3 = [1, 2, 3].map(n => { const q = R.tiers[n];
      return `<div class="pe${tier === n ? ' yo' : ''}${tier >= n ? ' ok' : ''}"><span class="tierb t${n}">${T('tier.n', n)}</span><b>${q ? T('subir.req', numV(q.v), num(q.vis), num(q.dir), num(q.sem)) : T('subir.alEntrar')}</b></div>`; }).join('');
    return box('subir', 'up', T('subir.t'), `<div class="pts-esc">${esc3}</div>
      <h3 class="h3">${P.sigue && P.sigue.tier ? T('subir.llevas', P.sigue.tier) : T('subir.llevas3')}</h3>${reqFilas()}
      <p class="note">${T('gen.cuenta')}</p><p class="note">${T('tier.bajar')}</p>`);
  }
  const P_ROWS = [['mision', 'flag'], ['video', 'stream'], ['corto', 'stream'], ['vis1000', 'friends'], ['megusta100', 'heart'], ['canjes10', 'ticket10'],
    ['nuevo', 'user'], ['torneo10', 'trophy'], ['jugtor5', 'friends'], ['metac', 'flag']];
  function puntosBox() {
    const R = S.reglas, tier = tierN(S.yo.tier), Pu = R.puntos || {}, B = R.bienvenida;
    const alDia = RG.alDia();
    return box('puntos', 'star', T('pts.como'), `<p class="sub">${T('pts.como.sub', num((S.yo.puntos || {}).semana))}</p>
      <ul class="meta-l pts-l">${P_ROWS.map(([k, i]) => { const p = k === 'mision' ? (R.ptsMision || {})[tier] : Pu[k];
        if (p == null) return '';
        const tope = k === 'video' || k === 'corto' ? T('pts.tope.dia', alDia) : hay('pts.tope.' + k) ? T('pts.tope.' + k) : '';
        return `<li><span class="mi">${ico(i, 26)}</span><span class="grow">${T('pts.' + k)}${tope ? `<small>${tope}</small>` : ''}</span><b>+${num(p)}</b></li>`; }).join('')}</ul>
      ${B ? `<p class="note">${T('pts.bienvenida', x10(B.mult), num(B.dias))}</p>` : ''}`);
  }
  function videosBox() {
    const L = S.yo.videos || [];
    const fila = v => { const k = RED[v.red] || 'yt';
      return `<div class="canal ${k} vid${v.cuenta === false ? ' no' : ''}">${logo(k)}<span class="grow"><b>${T('vid.tipo.' + (v.tipo || 'video'))}</b> · ${fueraA(v.url, esc(v.titulo))}
        <small>${fecha(v.at)} · ${Tn('vid.visitas', v.vistas, num(v.vistas))}${v.megusta != null ? ' · ' + Tn('vid.megusta', v.megusta, num(v.megusta)) : ''}${v.cuenta === false ? ` · <i>${T('vid.noCuenta')}</i>` : ''}${v.enlace ? ' · ' + T('vid.enlace') : ''}</small></span><b class="vid-p">${v.pts ? '+' + num(v.pts) : '—'}</b></div>`; };
    return box('vids', 'stream', T('vid.t'), `<p class="sub">${T('vid.sub')}</p>
      ${L.length ? L.map(fila).join('') : `<p class="note">${(S.yo.canales || []).length ? T('vid.nada') : T('vid.sinCanal')}</p>`}
      <p class="note">${T('gen.cuenta')}</p>`);
  }

  // ---------------- la tienda de puntos ----------------
  const TIENDA_ICO = { codigo: 'ticket10', skin: 'closet', torneo: 'trophy', sorteo: 'dice', dest: 'star', foto: 'user', video: 'stream' };
  function limTxt(l) {
    if (!l) return '';
    if (l.cada === 'semana') return Tn('lim.semana', l.n, num(l.n));
    if (l.cada === 'dia') return Tn('lim.dia', l.n, num(l.n));
    return T(l.cada === 'uno' ? 'lim.uno' : 'lim.siempre');
  }
  function activoTxt(k) {
    const a = S.yo.activos || {};
    if (k === 'skin' && a.skin) return T('tienda.act.skin', fecha(a.skin));
    if (k === 'torneo' && a.torneo) return T('tienda.act.torneo');
    if (k === 'dest' && a.dest) return T('tienda.act.dest', fecha(a.dest), hora(a.dest));
    if (k === 'video' && a.video) { const v = (S.yo.videos || []).find(x => x.id === a.video.id); return T('tienda.act.video', v ? v.titulo : a.video.id, fecha(a.video.hasta)); }
    if (k === 'foto' && a.foto) return T('tienda.act.foto');
    return '';
  }
  function tienda() {
    const y = S.yo, P = y.puntos || {}, R = S.reglas;
    const items = (R.tienda || []).map(r => ({ ...r, ...((y.tienda || []).find(t => t.k === r.k) || {}) }));
    const vids = (y.videos || []).filter(v => v.cuenta !== false && (v.red === 'youtube' || v.red === 'twitch') && v.id);
    const item = x => {
      // (25-12-2026) El código extra que sigue valiendo se ve siempre (antes, sólo recién comprado).
      const code = S.compras[x.k] || (x.k === 'codigo' && y.extras && y.extras[0] ? y.extras[0].code : '');
      const act = activoTxt(x.k), falta = x.por === 'puntos' || (P.saldo || 0) < x.pts;
      const conf = S.conf === 'compra:' + x.k;
      const dias = x.dias ? `<span class="chip">${Tn('tienda.dias', x.dias, num(x.dias))}</span>` : '';
      const elegir = x.k === 'video' && !act ? (vids.length ? `<select class="field" data-video-sel>${vids.map(v => `<option value="${esc(v.id)}"${v.id === S.videoSel ? ' selected' : ''}>${esc(v.titulo)}</option>`).join('')}</select>` : `<small>${T('tienda.video.nada')}</small>`) : '';
      let pie;
      if (x.por === 'limite' && !act) pie = `<div class="hecho-t">${x.hasta ? T('tienda.limite.hasta', fecha(x.hasta)) : T('tienda.limite')}</div>`;
      else if (act && !x.puede) pie = '';
      else pie = `<button class="btn small ${falta ? 'ghost' : conf ? 'rojo' : 'gold'}" data-act="compra" data-k="${esc(x.k)}"${falta || (x.k === 'video' && !vids.length) ? ' disabled' : ''}>${conf ? T('tienda.seguro', num(x.pts)) : T('tienda.pts', num(x.pts))}</button>${falta ? `<small>${T('tienda.faltan', num(x.pts - (P.saldo || 0)))}</small>` : ''}`;
      const html = `<div class="shop-i${act ? ' hecho' : ''}"><span class="mi">${ico(TIENDA_ICO[x.k] || 'shop', 34)}</span><b>${T('tienda.' + x.k + '.t')}</b>
        <small>${T('tienda.' + x.k + '.d', num(x.dias || 0))}</small>${x.premio ? premioChips(x.premio) : ''}
        <div class="row" style="justify-content:center;margin:4px 0"><span class="chip">${limTxt(x.lim && x.n ? { ...x.lim, n: x.n } : x.lim)}</span>${dias}</div>
        ${act ? `<div class="hecho-t">✔ ${act}</div>` : ''}${code ? codTap(code, ' mini') + PULSA() : ''}${elegir}${pie}</div>`;
      return x.tier > 1 ? lock(x.tier, html, true) : html;
    };
    const H = (P.hist || []).slice(0, 30);
    return box('tienda', 'shop', T('tienda.t'), `<div class="pts-big"><b>${num(P.saldo)}</b><small>${T('pts.paraGastar')}</small></div>
      <div class="shop">${items.map(item).join('')}</div>
      <h3 class="h3">${T('tienda.ultimo')}</h3>${H.length ? `<ul class="meta-l">${H.map(h => `<li><span class="grow">${histTxt(h)}<small>${fecha(h.at)}</small></span><b style="color:${h.n < 0 ? '#ff8f99' : 'var(--green)'}">${h.n > 0 ? '+' : ''}${num(h.n)}</b></li>`).join('')}</ul>` : `<p class="note">${T('tienda.nadaHist')}</p>`}`);
  }
  /** Una línea del historial de puntos (yo.puntos.hist: k, y en info lo que hace falta para contarlo; ref es un id interno: no se enseña). */
  function histTxt(h) {
    const k0 = String(h.k || ''), I = h.info && typeof h.info === 'object' ? h.info : {};
    const k = ({ meta: 'metac', directo: 'video' })[k0] || k0;   // (los que el motor apunta con otro nombre: creadores-motor.mjs)
    const base = hay('hist.' + k) ? T('hist.' + k) : T('hist.otro');
    const tk = I.k || (/^(tienda|compra)$/.test(k) && /^[a-z]+$/.test(h.ref || '') ? h.ref : '');
    let det = '';
    if (tk && hay('tienda.' + tk + '.t')) det = T('tienda.' + tk + '.t');
    else if (I.mision && hay('hist.m.' + I.mision)) det = T('hist.m.' + I.mision);
    else if (I.titulo) det = esc(String(I.titulo).slice(0, 80));
    else if (+I.jugaron > 0) det = num(I.jugaron);
    else if (+I.n > 0) det = num(I.n);
    return det ? `${base} · ${det}` : base;
  }

  // ---------------- la meta de los mejores (GET /creators/meta: lo que llevan los mejores de los rankings) ----------------
  const META_T = ['semana_s', 'semana_g', 'temporada_s', 'temporada_g'];
  function meta() {
    const M = S.meta;
    let cuerpo;
    if (!M || M.cargando) cuerpo = `<p class="sub">${T('gen.cargando')}</p>`;
    else if (M.err) cuerpo = `<p class="note">${errTxt(M.err)}</p><div class="row end"><button class="btn tiny" data-act="reintentar" data-que="meta">${T('gen.reintentar')}</button></div>`;
    else {
      const tb = (M.data.tablas || {})[S.metaTab] || { pokemon: [], builds: 0 }, tot = Math.max(1, tb.builds || 0);
      const nom = d => (S.nombres && S.nombres.get(+d)) || '#' + d;
      cuerpo = `<p class="sub">${T('meta.sub', num(M.data.top || 100))}</p>
        <div class="meta-t">${META_T.map(k => `<button class="chip${k === S.metaTab ? ' on' : ''}" data-meta="${k}">${T('meta.' + k)}</button>`).join('')}</div>
        ${(tb.pokemon || []).length ? `<ul class="meta-l">${tb.pokemon.slice(0, 8).map(([d, n, t], i) => { const p = n / tot * 100;
          return `<li><span class="pos-n">${i + 1}</span><img src="${foto(d)}" alt=""><span class="grow">${esc(nom(d))}<small>${t ? T('meta.mejor', mmss(t)) : ''}</small></span>
          <span class="pct">${barra(p, 25)}<small>${T('meta.pct', dec(p))}</small></span></li>`; }).join('')}</ul>` : `<p class="note">${T('meta.nada')}</p>`}`;
    }
    return box('meta', 'trophy', T('meta.t'), cuerpo);
  }

  function kit() {
    const it = [['../assets/icons/icon-512.png', T('kit.logo'), 'PNG 512 px'], ['../assets/banner/trailer.webp', T('kit.banner'), '1280 × 720'],
      ['../assets/og-image.jpg', T('kit.mini'), '1200 × 630']];
    return box('', 'bag', T('kit.t'), `<div class="kit">${it.map(([src, t, s]) => `<a class="kit-i" href="${src}" download><span class="ki"><img src="${src}" alt=""></span><b>${t}</b><small class="sub">${s}</small></a>`).join('')}</div>
      <h3 class="h3">${T('kit.fondos')}</h3><div class="kit">${FONDOS.map(([k, , ext]) => `<a class="kit-i" href="../assets/arenas/${k}.${ext || 'png'}" download><span class="ki"><img src="../assets/arenas/${k}.${ext || 'png'}" alt="" loading="lazy"></span><small class="sub">${T('fondo.' + k)}</small></a>`).join('')}</div>`);
  }

  // ---------------- el escaparate y «Creadores en directo» ----------------
  function creadoresLista() {
    const P = S.pub || {}, m = new Map();
    for (const c of [...(P.directo || []), ...(P.destacados || []), ...(P.top || [])]) if (c && c.codigo && !m.has(c.codigo)) m.set(c.codigo, c);
    return [...m.values()];
  }
  function creCard(c) {
    const v = directoDe(c.codigo), dest = (S.pub && S.pub.destacados || []).some(d => d.codigo === c.codigo);
    return `<div class="cre-c${dest || c.tier >= 2 ? ' dest' : ''}${v ? ' vivo' : ''}">${v ? `<span class="envivo">${T('gen.envivo')}</span>` : ''}
      ${imgCre(c)}<b>${esc(c.nombre)}</b><span class="tierb t${tierN(c.tier)}">${T('tier.n', tierN(c.tier))}</span>
      <small>${logosCre(c)} ${Tn('gen.miembros', c.miembros, num(c.miembros))}</small>
      ${v && seguro(v.url) ? `<a class="btn small rojo" href="${esc(seguro(v.url))}" target="_blank" rel="noopener noreferrer">${T('gen.verDirecto')}</a>` : `<a class="btn small ghost" href="#/c/${esc(c.codigo)}">${T('gen.verPagina')}</a>`}</div>`;
  }
  function escaparate(soloVivo) {
    if (soloVivo) {
      const L = (S.pub && S.pub.directo) || [];
      return L.length ? box('', 'stream', `${T('esc.vivo')} <span class="n">${num(L.length)}</span>`, `<div class="cre-g">${L.map(creCard).join('')}</div>`) : '';
    }
    const t = S.escTab, dest = new Set((S.pub && S.pub.destacados || []).map(c => c.codigo));
    const filtro = c => (t === 'vivo' ? !!directoDe(c.codigo) : /^(yt|tw|tk)$/.test(t) ? (c.canales || []).some(x => RED[x.red] === t) : true);
    const L = creadoresLista().filter(filtro).sort((a, b) => (!!directoDe(b.codigo) - !!directoDe(a.codigo)) || (dest.has(b.codigo) - dest.has(a.codigo)) || ((b.tier || 0) - (a.tier || 0)) || ((b.miembros || 0) - (a.miembros || 0)));
    return box('escap', 'friends', T('esc.t'), `<p class="sub">${T('esc.sub')}</p>
      <div class="meta-t">${[['todos', 'esc.todos'], ['vivo', 'esc.envivo'], ['yt', 'YouTube'], ['tw', 'Twitch'], ['tk', 'TikTok']].map(([k, tt]) => `<button class="chip${k === t ? ' on' : ''}" data-esc="${k}">${hay(tt) ? T(tt) : tt}</button>`).join('')}</div>
      ${L.length ? `<div class="cre-g">${L.map(creCard).join('')}</div>` : `<p class="note">${T('esc.nadie')}</p>`}`);
  }
  function enElJuego() {
    const v = (S.pub && S.pub.directo) || [], ab = new Set((S.pub && S.pub.torneos || []).filter(t => t.estado === 'abierto').map(t => t.creador && t.creador.codigo));
    return box('', 'star', T('juego.t'), `<p class="sub">${T('juego.sub')}</p>
      <div class="juego-mock"><div class="jm-t">${T('juego.vivo')} <small>${num(v.length)}</small></div>
        ${v.length ? v.slice(0, 6).map(c => `<div class="jm-r">${imgCre(c)}<span class="grow">${esc(c.nombre)}${ab.has(c.codigo) ? ` <small class="tor-ab">${T('juego.torAbierto')}</small>` : ''}</span>${logo(RED[c.red] || 'tw')}<span class="btn tiny gold">${T('juego.ver')}</span></div>`).join('')
        : `<p class="jm-p">${T('juego.nadie')}</p>`}</div>`);
  }
  // «Creadores con más miembros» y el creador de la semana (GET /creators/publico: top y semana).
  function topCreadores() {
    const P = S.pub || {}, L = (P.top || []).slice(0, 10), sem = P.semana, yo = miCodigo();
    return box('rankc', 'trophy', T('top.t'), `${sem ? `<div class="ganador">${imgCre(sem)}<div><small>${T('top.semana')}</small><b>${esc(sem.nombre)}</b><small>${T('top.semana.d')}</small></div></div>` : ''}
      ${L.length ? `<ul class="meta-l">${L.map((c, i) => `<li${c.codigo === yo ? ' class="yo-r"' : ''}><span class="pos-n">${i === 0 ? '👑' : i + 1}</span>${imgCre(c)}<span class="grow">${esc(c.nombre)}${c.codigo === yo ? ` <small style="display:inline">${T('gen.tuParen')}</small>` : ''}</span><b>${num(c.miembros)}</b></li>`).join('')}</ul>` : `<p class="note">${T('esc.nadie')}</p>`}
      <p class="note">${T('top.nota')}</p>`);
  }

  // ---------------- la comunidad del creador ----------------
  const enlaceCom = cod => new URL('./', location.origin + location.pathname).href + '#/c/' + cod;
  function comunidadBox() {
    const y = S.yo, cod = miCodigo(), cs = y.comunidadSemana || {}, a = y.activos || {}, codes = ((y.semana || {}).codigos || []).filter(c => c.code);
    const llega = [];
    for (const c of codes) llega.push(`<li class="ven">${ico('ticket10', 20)}<span class="grow">${T('com.llega.cod', c.n)}<small>${premioTxt((y.premio || {}).c, (y.premio || {}).t10)}</small></span></li>`);
    if (a.skin) llega.push(`<li class="ven">${ico('closet', 20)}<span class="grow">${T('com.llega.skin', fecha(a.skin))}</span></li>`);
    if (y.torneo && y.torneo.estado !== 'fin') llega.push(`<li class="ven">${ico('trophy', 20)}<span class="grow">${T('com.llega.torneo')}</span></li>`);
    const url = enlaceCom(cod);
    return box('', 'friends', T('com.t'), `<p class="sub">${T('com.sub', maxCom())}</p>
      <div class="verif cc"><span class="cod mono">${esc(cod)}</span><button class="btn small" data-copiar="${esc(cod)}">${T('gen.copiar')}</button></div>
      <div class="stats3"><div><b>${num(miembros())}</b><small>${T('com.miembros')}</small></div><div><b>${num(cs.nuevos)}</b><small>${T('com.nuevos')}</small></div><div><b>${num(cs.canjes)}</b><small>${T('com.canjes')}</small></div></div>
      <h3 class="h3">${T('com.llega')}</h3>${llega.length ? `<ul class="com-v">${llega.join('')}</ul>` : `<p class="note">${T('com.llega.nada')}</p>`}
      <p class="note">${y.tier >= 2 ? T('com.nota.t2') : T('com.nota.t1')}</p>
      <h3 class="h3">${T('com.asi')}</h3>${comCard(yoCre(), 'muestra')}
      <p class="note">${T('com.enlace')}</p><div class="overlay"><input class="field mono" readonly value="${esc(url)}"><button class="btn tiny" data-copiar="${esc(url)}">${T('gen.copiar')}</button></div>
      <p class="note">${T('com.cambiar')}</p>`);
  }
  function metaCom() {
    const y = S.yo, M = (y.comunidadSemana || {}).meta || { hecho: 0, n: 0 }, J = (S.reglas.jugador || {}).meta || {}, fin = (y.semana || {}).acaba;
    const ok = M.n > 0 && M.hecho >= M.n;
    return box('metac', 'flag', T('metac.t'), `<p class="sub">${T('metac.sub', num(M.n))}</p>
      <div class="mis${ok ? ' hecha' : ''}"><span class="mi">${ico('trophy', 28)}</span><div class="grow"><b>${T('gen.deN', num(M.hecho), num(M.n))}</b>${barra(M.hecho, M.n, ok)}</div><span class="cuenta">${ok ? '✔' : fin ? T('metac.quedan', dur(fin - ahora())) : ''}</span></div>
      <p class="note">${T('metac.premio', cajaTxt(J.caja), num((S.reglas.puntos || {}).metac))} ${T('metac.como', Math.round((J.pct || 0) * 100), num(J.min), num(J.max))}</p>
      <p class="note">${T('metac.torneos')}</p>`);
  }
  const cajaTxt = r => (hay('caja.' + r) ? T('caja.' + r) : T('caja.x'));
  function hitos() {
    const H = S.yo.hitos || { canjes: 0, lista: [] }, total = +H.canjes || 0, RH = S.reglas.hitos || [];
    const L = (RH.length ? RH : H.lista || []).map(r => ({ ...r, ...((H.lista || []).find(h => h.n === r.n && h.k === r.k) || {}) }));
    return box('', 'medal2', T('hito.t'), `<p class="sub">${T('hito.sub', num(total))}</p>
      ${L.map(h => { const ok = !!h.ok || total >= h.n, listo = h.listo !== false;
        return `<div class="mis${ok ? ' hecha' : ''}"><span class="mi">${ok ? '✔' : '🔒'}</span><div class="grow"><b>${T('hito.fila', num(h.n), HTML(T('hito.' + h.k, miCodigo())))}${listo ? '' : ` <span class="chip prox-c">${T('gen.prox')}</span>`}</b>${barra(total, h.n, ok)}</div>
          <span class="cuenta">${ok ? T('hito.ok') : T('hito.mas', num(h.n - total))}</span></div>`; }).join('')}
      <p class="note">${T('hito.nota')}</p>`);
  }
  // Lo que hace el juego por los creadores (lo que decidió el dueño el 17-12).
  function apoyos(pub) {
    const t = pub ? 0 : tierN(S.yo.tier), R = S.reglas, B = R.bienvenida, vid = (R.tienda || []).find(x => x.k === 'video');
    const A = [['stream', T('apoyo.menu.t'), T('apoyo.menu.d'), 1], ['friends', T('apoyo.gente.t'), T('apoyo.gente.d'), 1],
      ['up', T('apoyo.bienv.t'), B ? T('apoyo.bienv.d', x10(B.mult), num(B.dias)) : '', 1], ['star', T('apoyo.semana.t'), T('apoyo.semana.d'), 1],
      ['save', T('apoyo.video.t'), T('apoyo.video.d', num(vid ? vid.pts : 0), num(vid ? vid.dias : 0)), vid ? vid.tier || 1 : 1],
      ['trophy', T('apoyo.torneo.t'), T('apoyo.torneo.d'), 1]];
    return box('apoyos', 'heart', pub ? T('apoyo.tPub') : T('apoyo.t'), `<div class="rec-g">${A.map(([i, n, d, req]) => `<div class="rec-c${!pub && t < req ? ' off' : ''}" style="--ac:${acc(i)}"><span class="mi">${ico(i, 34)}</span><b>${n}</b><small>${d}</small>
      ${req > 1 ? `<span class="tierb t${req}">${pub || t < req ? T('apoyo.desde', req) : T('apoyo.tienes')}</span>` : ''}</div>`).join('')}</div>`);
  }

  // ================= herramientas (estilo, miniaturas, overlays, pantallas) =================
  const POKES = [[448, 'Lucario'], [25, 'Pikachu'], [6, 'Charizard'], [94, 'Gengar'], [143, 'Snorlax'], [150, 'Mewtwo'], [445, 'Garchomp'], [658, 'Greninja'], [384, 'Rayquaza'], [493, 'Arceus'], [234, 'Stantler'], [778, 'Mimikyu']];
  const est = () => S.estilo || { c1: '#ffd23f', c2: '#4f8cff', dex: 448, dis: '' };
  function estiloBox() {
    const E = est(), m = miembros(), oro = RG.oro(), arc = RG.arceus();
    const pokes = POKES.some(p => p[0] === +E.dex) ? POKES : [[+E.dex, '#' + E.dex], ...POKES];
    return box('estilo', 'star', T('estilo.t'), `<p class="sub">${T('estilo.sub')}</p>
      <form class="estilo-f" data-form="estilo">
        <label>${T('estilo.c1')}<input type="color" name="c1" value="${esc(E.c1)}"></label>
        <label>${T('estilo.c2')}<input type="color" name="c2" value="${esc(E.c2)}"></label>
        <label>${T('estilo.poke')}<select class="field" name="dex">${pokes.map(([d, n]) => `<option value="${d}"${d === +E.dex ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label>${T('estilo.dis')}<select class="field" name="dis"><option value="">${T('estilo.dis.normal')}</option><option value="oro"${E.dis === 'oro' ? ' selected' : ''}${m < oro ? ' disabled' : ''}>${T('estilo.dis.oro')}${m < oro ? ' ' + T('estilo.con', num(oro)) : ''}</option><option value="arceus"${E.dis === 'arceus' ? ' selected' : ''}${m < arc ? ' disabled' : ''}>${T('estilo.dis.arceus')}${m < arc ? ' ' + T('estilo.con', num(arc)) : ''}</option></select></label>
      </form>`);
  }
  let estiloT = 0;
  function guardarEstilo() {
    clearTimeout(estiloT);
    estiloT = setTimeout(async () => {
      const E = est();
      try { await post('/creators/estilo', { c1: E.c1, c2: E.c2, dex: +E.dex, dis: E.dis }); if (S.yo && S.yo.comunidad) S.yo.comunidad.estilo = { ...E }; toast(T('estilo.guardado'), 'ok'); }
      catch (e) { toast(errTxt(e, 'estilo'), 'mal'); }
    }, 800);
  }

  // El generador de miniaturas, con sus caras (una carpeta arrastrada), plantillas, pegatinas y formato vertical. Todo en su
  // ordenador: nada se sube.
  const FONDOS = [['dragon'], ['fire'], ['water', 0, 'jpg'], ['ice'], ['ghost'], ['grass'], ['electric'], ['rock'], ['fairy'], ['steel']];
  const MINI = { fondo: 'dragon', poke: 448, titulo: '', sub: '', color: '', lado: 'der', plantilla: 'cara', formato: 'h', cara: -1, pegatina: 'record' };
  const PEGATINAS = ['', 'nuevo', 'record', 'top1', 'shiny', 'imposible'];
  const CARAS = [];          // { n, url }: las fotos que arrastra (se quedan en su ordenador: URL.createObjectURL)
  const pegTxt = k => (k ? T('mini.peg.' + k).replace(/<[^>]*>/g, '') : '');
  function carasBox() {
    return `<div class="drop" id="caras" data-drop>
      <b>${ico('user', 20)} ${T('mini.caras')}</b><small>${T('mini.caras.d')}</small>
      <div class="row"><label class="btn tiny">${T('mini.carpeta')}<input type="file" data-caras webkitdirectory multiple hidden></label><label class="btn tiny ghost">${T('mini.fotos')}<input type="file" data-caras accept="image/*" multiple hidden></label></div>
      ${CARAS.length ? `<div class="caras-g"><button type="button" class="cara-i${MINI.cara < 0 ? ' on' : ''}" data-cara="-1">${T('mini.sinFoto')}</button>${CARAS.map((c, i) => `<button type="button" class="cara-i${MINI.cara === i ? ' on' : ''}" data-cara="${i}" title="${esc(c.n)}"><img src="${c.url}" alt=""></button>`).join('')}</div>` : ''}
    </div>`;
  }
  function miniaturas() {
    if (!MINI.titulo && !MINI.sub && !MINI.color) { MINI.titulo = T('mini.def.titulo').replace(/<[^>]*>/g, ''); MINI.sub = T('mini.def.sub').replace(/<[^>]*>/g, ''); MINI.color = est().c1; MINI.poke = +est().dex || 448; }
    const sel = (name, ops, v) => `<select class="field" name="${name}">${ops.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
    const V = MINI.formato === 'v', E = est();
    const pokes = POKES.some(p => p[0] === +MINI.poke) ? POKES : [[+MINI.poke, '#' + MINI.poke], ...POKES];
    return box('mini', 'save', T('mini.t'), `<p class="sub">${T('mini.sub')}</p>
      <div class="mini-g"><div><canvas id="miniCv" width="${V ? 1080 : 1280}" height="${V ? 1920 : 720}"${V ? ' class="vert"' : ''}></canvas>${carasBox()}</div>
      <form class="mini-f" data-form="mini">
        <label>${T('mini.formato')}${sel('formato', [['h', T('mini.formato.h')], ['v', T('mini.formato.v')]], MINI.formato)}</label>
        <label>${T('mini.plantilla')}${sel('plantilla', [['cara', T('mini.pl.cara')], ['clasica', T('mini.pl.clasica')], ['vs', T('mini.pl.vs')]], MINI.plantilla)}</label>
        <label>${T('mini.grande')}<input class="field" name="titulo" maxlength="32" value="${esc(MINI.titulo)}"></label>
        <label>${T('mini.peque')}<input class="field" name="sub" maxlength="40" value="${esc(MINI.sub)}"></label>
        <label>${T('mini.fondo')}${sel('fondo', FONDOS.map(([k]) => [k, T('fondo.' + k)]), MINI.fondo)}</label>
        <label>${T('mini.poke')}${sel('poke', pokes.map(([d, n]) => [d, esc(n)]), MINI.poke)}</label>
        <label>${T('mini.color')}${sel('color', [[E.c1, T('mini.color.tuyo')], ['#ffd23f', T('mini.color.amarillo')], ['#ffffff', T('mini.color.blanco')], ['#ff5f6d', T('mini.color.rojo')], ['#5fe08a', T('mini.color.verde')], ['#9fd4ff', T('mini.color.azul')]], MINI.color)}</label>
        <label>${T('mini.pegatina')}${sel('pegatina', PEGATINAS.map(k => [k, k ? T('mini.peg.' + k) : T('mini.peg.ninguna')]), MINI.pegatina)}</label>
        <label>${T('mini.lado')}${sel('lado', [['der', T('mini.lado.der')], ['izq', T('mini.lado.izq')]], MINI.lado)}</label>
        <button type="button" class="btn gold" data-act="bajar-mini">${T('mini.bajar')}</button>
      </form></div>`);
  }
  const imgs = {};
  const imgDe = src => imgs[src] || (imgs[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }));
  let miniN = 0;
  async function pintarMini() {
    const cv = $('#miniCv'); if (!cv) return;
    const n = ++miniN, x = cv.getContext('2d'), W = cv.width, H = cv.height, V = H > W, izq = MINI.lado === 'izq', P = MINI.plantilla;
    const f = FONDOS.find(a => a[0] === MINI.fondo) || FONDOS[0], peg = pegTxt(MINI.pegatina);
    // Sin foto suya, en «tu cara» y «VS» va una silueta, para que se vea dónde irá.
    const cs = MINI.cara >= 0 && CARAS[MINI.cara] ? CARAS[MINI.cara].url : P !== 'clasica' ? cara('', true) : '';
    const [bg, pk, lg, cr] = await Promise.all([imgDe(`../assets/arenas/${f[0]}.${f[2] || 'png'}`), imgDe(foto(MINI.poke)), imgDe('../assets/icons/icon-192.png'), cs ? imgDe(cs) : null]);
    try { await document.fonts.load('700 100px Pixelify'); } catch (e) { /* sin la letra, la de siempre */ }
    if (n !== miniN || cv !== $('#miniCv')) return;   // (se ha vuelto a pintar mientras cargaba)
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = false; x.textBaseline = 'alphabetic';
    if (bg) { const sc = Math.max(W / bg.width, H / bg.height); x.drawImage(bg, (W - bg.width * sc) / 2, (H - bg.height * sc) / 2, bg.width * sc, bg.height * sc); } else { x.fillStyle = '#1a3170'; x.fillRect(0, 0, W, H); }
    const g = V ? x.createLinearGradient(0, 0, 0, H) : x.createLinearGradient(0, 0, W, 0);
    if (V) { g.addColorStop(0, 'rgba(5,10,30,.85)'); g.addColorStop(0.45, 'rgba(5,10,30,.15)'); g.addColorStop(1, 'rgba(5,10,30,.5)'); }
    else { g.addColorStop(izq ? 1 : 0, 'rgba(5,10,30,.85)'); g.addColorStop(izq ? 0.3 : 0.7, 'rgba(5,10,30,.15)'); }
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const poke = (cx, cy, Sc) => { if (!pk) return; const w = pk.width * Sc, h = pk.height * Sc, px = cx - w / 2, py = cy - h / 2;
      x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowOffsetX = Sc; x.shadowOffsetY = Sc; x.fillStyle = '#f4f8ff'; x.fillRect(px - Sc, py - Sc, w + 2 * Sc, h + 2 * Sc); x.restore();
      x.fillStyle = '#0b1838'; x.fillRect(px - Sc / 2, py - Sc / 2, w + Sc, h + Sc); x.imageSmoothingEnabled = false; x.drawImage(pk, px, py, w, h); };
    const dibCara = (cx, bottom, h) => { if (!cr) return; const w = h * cr.width / cr.height;
      x.save(); x.imageSmoothingEnabled = true; x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = 34; x.drawImage(cr, cx - w / 2, bottom - h, w, h); x.restore(); };
    const linea = (t, size, tx, y, color, al, maxW) => { let sz = size; x.textAlign = al; x.font = `700 ${sz}px Pixelify, sans-serif`;
      while (x.measureText(t).width > maxW && sz > 24) { sz -= 4; x.font = `700 ${sz}px Pixelify, sans-serif`; }
      x.lineJoin = 'round'; x.lineWidth = sz / 6; x.strokeStyle = '#0a1430'; x.strokeText(t, tx, y);
      x.fillStyle = '#0a1430'; x.fillText(t, tx + sz / 14, y + sz / 14); x.fillStyle = color; x.fillText(t, tx, y); };
    const titulo = (tx, y0, al, maxW, size) => {
      const pal = MINI.titulo.trim().split(/\s+/), dos = MINI.titulo.length > 14 && pal.length > 1, m = Math.ceil(pal.length / 2);
      if (dos) { linea(pal.slice(0, m).join(' '), size, tx, y0, MINI.color, al, maxW); linea(pal.slice(m).join(' '), size, tx, y0 + size * 1.1, MINI.color, al, maxW); }
      else linea(MINI.titulo, size * 1.1, tx, y0 + size * 0.5, MINI.color, al, maxW);
      if (MINI.sub.trim()) linea(MINI.sub.trim(), size * 0.54, tx, y0 + size * (dos ? 2 : 1.6), '#ffffff', al, maxW);
    };
    if (!V) {
      const lado = izq ? 0.22 * W : 0.78 * W, tx = izq ? W - 60 : 60, al = izq ? 'right' : 'left';
      if (P === 'vs') { dibCara(izq ? 0.78 * W : 0.22 * W, H, H * 0.92); poke(izq ? 0.22 * W : 0.78 * W, H * 0.45, 9); linea('VS', 170, W / 2, H * 0.55, '#ff5f6d', 'center', 400); linea(MINI.titulo, 84, W / 2, H - 46, MINI.color, 'center', W - 120); }
      else if (P === 'cara') { poke(izq ? lado + 190 : lado - 190, H * 0.66, 5); dibCara(lado, H, H * 0.98); titulo(tx, 300, al, W - 660, 112); }
      else { if (cr) { poke(izq ? lado + 70 : lado - 70, H * 0.38, 8); dibCara(izq ? lado - 70 : lado + 70, H, H * 0.66); } else poke(lado, H / 2 + 20, 12); titulo(tx, 300, al, W - 600, 118); }
    } else {
      titulo(W / 2, 440, 'center', W - 120, 130);
      if (P === 'vs') { dibCara(W * (izq ? 0.7 : 0.3), H, H * 0.45); poke(W * (izq ? 0.28 : 0.72), H * 0.68, 9); linea('VS', 190, W / 2, H * 0.62, '#ff5f6d', 'center', 400); }
      else if (P === 'cara') { poke(W * (izq ? 0.25 : 0.75), H * 0.6, 7); dibCara(W / 2, H, H * 0.56); }
      else { if (cr) { poke(W / 2, H * 0.58, 11); dibCara(W * (izq ? 0.28 : 0.72), H, H * 0.38); } else poke(W / 2, H * 0.68, 18); }
    }
    if (peg) {
      const px = V ? W - 210 : izq ? 190 : W - 190, py = V ? 250 : 110;
      x.save(); x.translate(px, py); x.rotate(-0.18); x.font = '700 54px Pixelify, sans-serif';
      const w = x.measureText(peg).width + 50;
      x.fillStyle = '#0a1430'; x.fillRect(-w / 2 + 8, -36, w, 88); x.fillStyle = '#e8343f'; x.fillRect(-w / 2, -44, w, 88);
      x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(-w / 2, -44, w, 88);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(peg, 0, 4); x.restore(); x.textBaseline = 'alphabetic';
    }
    if (lg) { const lx = V ? W / 2 - 190 : izq ? W - 60 - 300 : 60, ly = V ? 80 : 40; x.drawImage(lg, lx, ly, 72, 72); x.textAlign = 'left'; x.font = '700 44px Pixelify, sans-serif'; x.lineWidth = 8; x.strokeStyle = '#0a1430'; x.strokeText('PokéSurvivor', lx + 86, ly + 52); x.fillStyle = '#ffd23f'; x.fillText('PokéSurvivor', lx + 86, ly + 52); }
  }
  async function leerEntrada(ent, out) {
    if (ent.isFile) { const f = await new Promise(r => ent.file(r, () => r(null))); if (f) out.push(f); }
    else if (ent.isDirectory) { const rd = ent.createReader(); let lote; do { lote = await new Promise(r => rd.readEntries(r, () => r([]))); for (const e of lote) await leerEntrada(e, out); } while (lote.length); }
  }
  function addCaras(files) {
    const nuevas = [...files].filter(f => /^image\//.test(f.type)).slice(0, Math.max(0, 40 - CARAS.length));
    for (const f of nuevas) CARAS.push({ n: f.name, url: URL.createObjectURL(f) });
    if (nuevas.length) MINI.cara = CARAS.length - nuevas.length;
    pintarEn('mini', miniaturas()); pintarMini();
    toast(nuevas.length ? Tn('mini.anadidas', nuevas.length, nuevas.length) : T('mini.nada'));
  }

  // Los overlays para OBS (creators/overlay.html): con tus colores; alguno, con los miembros de tu comunidad o con el Tier 2.
  const OVS = [{ k: 'codigo', tier: 2 }, { k: 'miembros' }, { k: 'metam' }, { k: 'torneo' }, { k: 'canjes', tier: 2 }, { k: 'alertas', tier: 2 },
    { k: 'partida', prox: true }, { k: 'oro', m: 'oro' }, { k: 'arceus', m: 'arceus' }];
  const OV = {};
  const POS = ['ai', 'ad', 'bi', 'bd'], TAM = ['p', 'm', 'g'];
  // (La meta de miembros del overlay: la siguiente de éstas; la misma lista que creators/overlay.js.)
  const METAS_M = [25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
  const metaM = m => METAS_M.find(x => x > m) || Math.ceil((m + 1) / 100000) * 100000;
  const base = () => new URL('./', location.origin + location.pathname).href;
  const ovUrl = (pag, q) => base() + pag + '?' + new URLSearchParams({ k: S.yo.comunidad.overlay || '', ...q, l: LANG }).toString();
  const tapada = u => u.replace(/([?&]k=)[^&]*/, '$1••••••••');
  function ovMock(k) {
    const y = S.yo, D = S.ov && S.ov.data || {}, cod = miCodigo(), nom = esc(nombreYo()), m = miembros(), mm = metaM(m);
    const sem = D.semana || ((y.semana || {}).codigos || []).find(c => c.code);
    const code = sem ? esc(sem.code) : esc(cod), libres = sem ? Math.max(0, (sem.max || 0) - (sem.usos || 0)) : null;
    const tor = D.torneo, rk = tor && tor.ranking || [];
    return {
      codigo: `<div class="ovm"><small>${T('ov.m.codigoDe', nombreYo())}</small><b class="mono">${code}</b><small>${libres != null ? Tn('ov.m.libres', libres, num(libres)) : T('ov.m.unete')}</small></div>`,
      miembros: `<div class="ovm fila-o">${ico('friends', 26)}<div><b>${num(m)}</b><small>${T('ov.m.enCom', nombreYo())}</small></div></div>${D.ultimoMiembro ? `<div class="ovm aviso-o">${T('ov.m.unido', HTML(jn(D.ultimoMiembro)))}</div>` : ''}`,
      metam: `<div class="ovm"><small>${T('ov.m.meta', num(mm))}</small>${barra(m, mm, true)}<small>${num(m)} / ${num(mm)}</small></div>`,
      torneo: `<div class="ovm lista-o"><small>🏆 ${tor ? T('ov.m.torneo', T('crit.' + tor.crit)) : T('ov.m.sinTorneo')}</small>${rk.slice(0, 3).map((r, i) => `<div>${i + 1}. ${jn(r)} · ${fmtV(tor.crit, r.v)}</div>`).join('')}</div>`,
      canjes: `<div class="ovm cinta-o">🎟 ${(D.canjes || []).length ? D.canjes.slice(0, 5).map(jn).join(' · ') : T('ov.m.sinCanjes')}</div>`,
      oro: `<div class="ovm"><small>${T('ov.m.codigoDe', nombreYo())}</small><b class="mono">${code}</b></div>`,
      arceus: `<div class="ovm fila-o"><img src="${foto(493)}" alt=""><div><small>${T('ov.m.codigoDe', nombreYo())}</small><b class="mono">${code}</b></div></div>`,
      partida: `<div class="ovm"><small>${nom}</small><b>—:—</b></div>`
    }[k];
  }
  function ovCard(x) {
    const o = OV[x.k] || (OV[x.k] = { pos: x.k === 'torneo' ? 'ad' : x.k === 'canjes' ? 'bi' : 'bd', tam: 'm' }), E = est();
    const fijo = x.k === 'oro' || x.k === 'arceus';
    const u = ovUrl('overlay.html', { t: x.k, pos: o.pos, tam: o.tam });
    const sel = (nm, ops, v) => `<select class="field" data-ov="${x.k}" name="${nm}">${ops.map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${T('ov.' + nm + '.' + k)}</option>`).join('')}</select>`;
    const dis = fijo ? x.k : E.dis;
    const dentro = x.k === 'alertas' ? `<div class="alerta fija" id="alerta"><img src="${foto(+E.dex || 25)}" alt=""><div><b>${T('ov.alerta', T('ov.unJugador'))}</b><small>${premioTxt((S.yo.premio || {}).c, (S.yo.premio || {}).t10)}</small></div></div>`
      : `<div class="ov-el p-${fijo ? 'bd' : o.pos} t-${o.tam}">${ovMock(x.k)}</div>`;
    const html = `<div class="ov-c"><div class="ov-prev${dis ? ' dis-' + dis : ''}" style="--c1:${esc(E.c1)};--c2:${esc(E.c2)}"><img class="ov-bg" src="../assets/arenas/ghost.png" alt="">${dentro}</div>
      <b>${T('ov.' + x.k + '.t')}${x.prox ? ` <span class="chip prox-c">${T('gen.prox')}</span>` : ''}</b><small>${T('ov.' + x.k + '.d')}</small>
      ${x.prox ? '' : fijo ? `<button class="btn tiny ${E.dis === x.k ? 'ghost' : 'gold'}" data-dis="${E.dis === x.k ? '' : x.k}">${E.dis === x.k ? T('ov.quitarDis') : T('ov.usarDis')}</button>`
        : `${x.k === 'alertas' ? `<button class="btn tiny gold" data-act="alerta">${T('ov.probar')}</button>` : `<div class="row">${sel('pos', POS, o.pos)}${sel('tam', TAM, o.tam)}</div>`}
          <div class="overlay"><input class="field mono" readonly value="${esc(tapada(u))}"><button class="btn tiny" data-copiar="${esc(u)}">${T('gen.copiar')}</button></div>`}</div>`;
    return x.prox ? html.replace('class="ov-c"', 'class="ov-c prox"') : x.tier ? lock(x.tier, html, true) : x.m ? lockM(RG[x.m](), html) : html;
  }
  const fmtV = (crit, v) => (crit === 'tiempo' ? mmss(v) : num(v));   // (dano: el daño que hizo la partida)
  function overlays() {
    const conf = S.conf === 'ov-nueva';
    return box('ovs', 'stream', T('ov.t'), `<p class="sub">${T('ov.sub')}</p>
      <div class="ov-g">${OVS.map(ovCard).join('')}</div>
      <div class="row end"><small class="sub grow">${T('ov.clave.d')}</small><button class="btn tiny ${conf ? 'rojo' : 'ghost'}" data-act="ov-nueva">${conf ? T('ov.clave.seguro') : T('ov.clave')}</button></div>`);
  }
  // Las pantallas del directo (creators/pantalla.html): empezando, pausa y final.
  const PANT = ['empieza', 'pausa', 'fin'];
  function pantallas() {
    const k = S.pantSel, u = ovUrl('pantalla.html', { p: k }), E = est(), y = S.yo, sem = ((y.semana || {}).codigos || []).find(c => c.code);
    return box('pant', 'stream', T('pant.t'), `<p class="sub">${T('pant.sub')}</p>
      <div class="meta-t">${PANT.map(kk => `<button class="chip${kk === k ? ' on' : ''}" data-pant="${kk}">${T('pant.' + kk)}</button>`).join('')}</div>
      <div class="pant-prev${E.dis ? ' dis-' + E.dis : ''}" style="--c1:${esc(E.c1)};--c2:${esc(E.c2)}"><img class="ov-bg" src="../assets/arenas/dragon.png" alt="">
        <div class="pant-in"><b>${T('pant.' + k)}</b><small>${esc(nombreYo())} · PokéSurvivor</small><div class="pant-cod">${sem ? `${T('pant.codigo')} <span class="mono">${esc(sem.code)}</span> · ` : ''}${T('pant.unete')} <span class="mono">${esc(miCodigo())}</span></div></div>
        <img class="pant-mon" src="${foto(+E.dex || 448)}" alt=""></div>
      <div class="overlay"><input class="field mono" readonly value="${esc(tapada(u))}"><button class="btn tiny" data-copiar="${esc(u)}">${T('gen.copiar')}</button></div>`);
  }

  // ================= el torneo del creador (para todos los tiers; el de Tier 1, sin premio) =================
  const MEDALLA = ['🥇', '🥈', '🥉'];
  /** El premio del que gana ahora mismo (las tablas de GET /creators/reglas: torneo.tabla, mult y el ×1,5 de la tienda).
   *  best: lo que DURA la partida que gana (en los dos retos, como el servidor: creadores-motor.mjs premioTorneo). */
  function premioTorneo(n, best, crit, bono) {
    const R = S.reglas.torneo || {}, tabla = (R.tabla || []).slice().sort((a, b) => a[0] - b[0]);
    let B = null;
    for (const f of tabla) if (n >= f[0]) B = f;
    if (!B || n < (R.minJug || 5)) return null;
    let m = 1;
    for (const [s, x] of (R.mult || []).slice().sort((a, b) => a[0] - b[0])) if (best >= s) m = x;
    const b = (bono ? RG.bono() : 1) * (S.yo && S.yo.tier >= 3 ? RG.t3() : 1);
    return { c: Math.round(B[1] * m * b), t: Math.round(B[2] * m * b), m, b, base: B };
  }
  function comoSeCalcula() {
    const R = S.reglas.torneo || {}, tabla = (R.tabla || []).slice().sort((a, b) => a[0] - b[0]);
    const filas = tabla.map((f, i) => { const sig = tabla[i + 1];
      return sig ? T('tor.calc.rango', num(f[0]), num(sig[0] - 1), num(f[1]), numV(f[2])) : T('tor.calc.mas', num(f[0]), num(f[1]), numV(f[2])); }).join('; ');
    const mult = (R.mult || []).slice().sort((a, b) => a[0] - b[0]).map(([s, x]) => T('tor.calc.mult', Math.round(s / 60), x10(x))).join('; ');
    const parte = R.parte || [1, 0.5, 0.25];
    return `<details class="faq"><summary>${T('tor.calc.t')}</summary><p>${T('tor.calc.gente', HTML(filas))} ${mult ? T('tor.calc.partida', HTML(mult)) : ''} ${T('tor.calc.parte', num((parte[1] || 0.5) * 100), num((parte[2] || 0.25) * 100))} ${T('tor.calc.tienda')} ${T('tor.calc.t3', x10(RG.t3()))}</p></details>`;
  }
  function premioHtml(t, n, best) {
    if (!t.premio && S.yo.tier >= 2) return `<div class="premio-t"><small>${T('tor.sinPremio.tope', num((S.reglas.torneo || {}).premiosDia || 5))}</small></div>`;
    if (!t.premio && S.yo.tier < 2) return lock(2, `<div class="premio-t"><b>${T('tor.premio.t')}</b><span class="cod mono">${T('tor.premio.t2')}</span><small>${T('tor.premio.t1')}</small></div>`, true);
    const P = premioTorneo(n, best, t.crit, t.bono), minJ = (S.reglas.torneo || {}).minJug || 5;
    return `<div class="premio-t"><b>${t.estado === 'fin' ? T('tor.premio.fin') : T('tor.premio.ahora')}</b>
      ${P ? `<span class="cod mono">${premioTxt(P.c, P.t)}</span><small>${T('tor.premio.calc', num(n), num(P.base[1]), numV(P.base[2]))}${' · ' + T('tor.premio.mult', mmss(best), x10(P.m))}${P.b > 1 ? ` · <b class="bono">${T('tor.bono')}</b>` : ''}</small>`
        : `<small>${T('tor.premio.min', num(minJ))}</small>`}
      ${comoSeCalcula()}</div>`;
  }
  const rankTor = (t, n = 10) => {
    const L = (t.apuntados || []).filter(a => a.estado === 'hecho').sort((a, b) => (b.v || 0) - (a.v || 0)).slice(0, n);
    return L.length ? `<ul class="meta-l">${L.map((g, i) => `<li><span class="pos-n">${MEDALLA[i] || i + 1}</span><span class="grow">${jn(g)}</span><b>${fmtV(t.crit, g.v)}</b></li>`).join('')}</ul>` : `<p class="note">${T('tor.nadieJugado')}</p>`;
  };
  function torneo() {
    const y = S.yo, t = y.torneo, tier = y.tier, R = S.reglas.torneo || {}, act = y.activos || {}, vivo = directoDe(miCodigo());
    const crit = c => T('crit.' + c);
    let cuerpo;
    if (!t || (t.estado === 'fin' && S.torNuevo)) {
      cuerpo = `<p class="sub">${T('tor.nuevo.sub', espMin(), num(R.maxHoras || 4))}</p>
        <div class="row"><label class="lab">${T('tor.reto')}<select class="field" data-tor-crit>${['tiempo', 'dano'].map(k => `<option value="${k}"${k === S.torCrit ? ' selected' : ''}>${crit(k)}</option>`).join('')}</select></label></div>
        <ol class="pasos-t"><li><b>${T('tor.paso1')}</b><small>${T('tor.paso1.d')}</small></li><li><b>${T('tor.paso2', espMin())}</b><small>${T('tor.paso2.d')}</small></li><li><b>${T('tor.paso3')}</b><small>${T('tor.paso3.d')}</small></li><li><b>${T('tor.paso4')}</b><small>${T('tor.paso4.d')}</small></li></ol>
        ${act.torneo ? `<p class="note"><b class="bono">${T('tor.bono')}</b> ${T('tor.bono.puesto')}</p>` : ''}
        ${tier >= 3 ? `<div class="row"><label class="lab">${T('tor.clave')}<input class="field mono" data-tor-clave maxlength="12" autocomplete="off" spellcheck="false" value="${esc(S.torClave)}" placeholder="${esc(T('tor.clave.ph'))}" style="text-transform:uppercase"></label></div>
          <p class="note">${T('tor.clave.d')}</p>` : ''}
        ${tier < 2 ? `<p class="note">${T('tor.t1')}</p>` : `<p class="note">${T('tor.tope.d', num(R.premiosDia || 5))}</p>`}
        <div class="row end"><button type="button" class="btn gold" data-act="tor-abrir">${T('tor.abrir')}</button></div>`;
    } else if (t.estado === 'abierto') {
      const ap = t.apuntados || [], q = Math.max(0, (t.puedeEmpezar || 0) - ahora()), conf = S.conf === 'tor-cancelar';
      cuerpo = `${t.clave ? `<p class="note">🔒 ${T('tor.clave.puesto', HTML(`<span class="cod mono">${esc(t.clave)}</span>`))}</p>` : ''}<div class="lobby-t"><div class="grow"><b>${q ? T('tor.ab.apuntando') : T('tor.ab.ya')}</b><small>${crit(t.crit)}</small></div><span class="cuenta-g" data-hasta="${+t.puedeEmpezar || 0}"${q ? ' data-fin="1"' : ''}>${mmss(q / 1000)}</span></div>
        <div class="stats3"><div><b>${num(ap.length)}</b><small>${T('tor.apuntados')}</small></div><div><b>${vivo ? T('tor.vivo.si') : T('tor.vivo.no')}</b><small>${T('tor.envivo')}</small></div><div><b>${t.premio ? '✔' : '—'}</b><small>${T('tor.conPremio')}</small></div></div>
        ${ap.length ? `<ul class="meta-l lobby-l">${ap.slice().reverse().slice(0, 12).map(a => `<li><span class="grow">${jn(a)}</span><button type="button" class="btn tiny ghost" data-act="tor-quitar" data-uid="${esc(a.uid)}">${T('tor.quitar')}</button></li>`).join('')}</ul>${ap.length > 12 ? `<p class="note">${T('tor.yMas', num(ap.length - 12))}</p>` : ''}` : `<p class="note">${T('tor.ab.nadie')}</p>`}
        <div class="row end"><button type="button" class="btn tiny ${conf ? 'rojo' : 'ghost'}" data-act="tor-cancelar">${conf ? T('tor.cancelar.seguro') : T('tor.cancelar')}</button>
          <button type="button" class="btn gold" data-act="tor-empezar"${q || !ap.length ? ' disabled' : ''}>${q ? T('tor.ab.espera') : T('tor.empezar', num(ap.length))}</button></div>
        <p class="note">${vivo ? T('tor.ab.vivo') : T('tor.ab.noVivo')} ${T('tor.ab.quitar')}</p>
        <h3 class="h3">${T('tor.asiDirecto')}</h3><div class="obs-mock"><img src="../assets/arenas/dragon.png" alt="">
          <div class="ov-lobby"><b>${T('ov.tor.abierto')}</b><span>${T('ov.tor.unete', HTML(`<span class="mono">${esc(miCodigo())}</span>`))}</span>
          <span class="cuenta-g" data-hasta="${+t.puedeEmpezar || 0}">${mmss(q / 1000)}</span><small>${Tn('ov.tor.apuntados', ap.length, num(ap.length))}</small></div></div>
        <p class="note">${T('tor.ab.juego')}</p>`;
    } else if (t.estado === 'marcha') {
      // (19-12-2026, el dueño: «pasadas 3 horas me seguían saliendo 7 dentro») faltan: los que juegan (o aún pueden entrar); fuera:
      // pasada la salida, los que no entraron a tiempo o cerraron el juego sin acabar (el servidor: creadores.mjs torneoDe).
      const ap = t.apuntados || [], hechos = ap.filter(a => a.estado === 'hecho'), faltan = ap.filter(a => a.estado === 'jugando' || a.estado === 'falta'),
        fuera = ap.filter(a => a.estado === 'fuera');
      // (lo que dura la partida del que va primero: el servidor ordena por v y, a igualdad, por lo que dura)
      const top = hechos.slice().sort((a, b) => (+b.v || 0) - (+a.v || 0) || (+b.secs || 0) - (+a.secs || 0))[0];
      const best = top ? +top.secs || +top.v || 0 : 0, conf = S.conf === 'tor-acabar', confC = S.conf === 'tor-cancelar';
      cuerpo = `<div class="row" style="margin:0 0 10px"><b class="grow">${T('tor.marcha', crit(t.crit))}</b>${t.empieza ? `<span class="chip">${T('tor.empezo', hora(t.empieza))}</span>` : ''}</div>
        <div class="stats3"><div><b>${num(ap.length)}</b><small>${T('tor.apuntados')}</small></div><div><b>${num(hechos.length)}</b><small>${T('tor.jugado')}</small></div><div><b>${num(faltan.length)}</b><small>${T('tor.falta')}</small></div></div>
        ${rankTor(t)}
        ${faltan.length ? `<p class="sub" style="margin-top:10px">${T('tor.faltaSu')}</p><div class="row">${faltan.slice(0, 40).map(g => `<span class="chip">${jn(g)}${g.estado === 'jugando' ? ` · <i class="jug">${T('tor.jugando')}</i>` : ''}</span>`).join('')}</div>` : ''}
        ${fuera.length ? `<p class="sub" style="margin-top:10px">${T('tor.fueraSu', num(fuera.length))}</p><div class="row">${fuera.slice(0, 40).map(g => `<span class="chip" style="opacity:.6">${jn(g)}</span>`).join('')}</div>` : ''}
        ${premioHtml(t, hechos.length, best)}
        <div class="row end"><button type="button" class="btn tiny ${confC ? 'rojo' : 'ghost'}" data-act="tor-cancelar">${confC ? T('tor.cancelar.seguro') : T('tor.cancelar')}</button>
          <button type="button" class="btn ${conf ? 'rojo' : 'gold'}" data-act="tor-acabar">${conf ? T('tor.acabar.seguro') : T('tor.acabar')}</button></div>
        <p class="note">${T('tor.acabar.d', num(R.maxHoras || 4))} ${T('tor.cancelar.marcha')}</p>`;
    } else {
      const G = t.ganadores || [], hechos = (t.apuntados || []).filter(a => a.estado === 'hecho');
      cuerpo = hechos.length ? `${G.length ? `<div class="ganador"><span class="pos-n">🥇</span><div><small>${T('tor.gano')}</small><b>${esc(G[0].nombre)}</b><small>${fmtV(t.crit, G[0].v)} · ${crit(t.crit)}</small></div></div>
          <div class="code-c tiene"><div class="t">${T('tor.codigos')}${t.bono ? ` · <b class="bono">${T('tor.bono')}</b>` : ''}</div>
          <ul class="meta-l">${G.map(g => `<li><span class="pos-n">${MEDALLA[(g.pos || 1) - 1] || g.pos}</span><span class="grow">${jn(g)}<small>${premioTxt(g.c, g.t10)}</small></span>${g.canjeado ? `<span class="chip">${T('tor.canjeado')}</span>` : codTap(g.code, ' mini')}</li>`).join('')}</ul>
          <div class="uso">${T('tor.codigos.d')}</div></div>`
        : `<p class="note">${t.tope ? T('tor.sinPremio.tope', num((S.reglas.torneo || {}).premiosDia || 5)) : t.premio === false && tier < 2 ? T('tor.sinPremio.t1') : T('tor.sinPremio', num((S.reglas.torneo || {}).minJug || 5))}</p>`}
        <h3 class="h3">${T('tor.quedo')}</h3>${rankTor(t, 10)}` : `<p class="sub">${T('tor.nadie')}</p>`;
      cuerpo += `<div class="row end"><button type="button" class="btn gold" data-act="tor-nuevo">${T('tor.otro')}</button></div>`;
    }
    return box('torneo', 'trophy', T('tor.t'), cuerpo);
  }
  // Los códigos de sorteo (Tier 2 y 3: de la tienda; el Tier 3, además, gratis cada semana).
  function sorteos() {
    const L = S.yo.sorteos || [];
    return box('sorteos', 'dice', T('sorteo.t'), `<p class="sub">${T('sorteo.sub', num(RG.sorteosT3()), num(RG.sorteoN(1)), num(RG.sorteoN(2)))}</p>
      ${L.length ? `<div class="codes c3">${L.map(c => `<div class="code-c${c.usado ? '' : ' tiene'}"><div class="t">${c.usado ? T('sorteo.usado') : T('sorteo.sinUsar')}</div>
        ${c.usado ? `<span class="cod mono tapado">${esc(c.code)}</span>` : codTap(c.code)}<div class="uso">${c.usado ? (c.por ? T('sorteo.por', c.por) : '') : T('gen.pulsaCopiar')}</div></div>`).join('')}</div>`
        : `<p class="note">${T('sorteo.nada')}</p>`}
      <div class="row end"><button class="btn small gold" data-sec="tienda">${T('pts.irTienda')}</button></div>`);
  }

  // ================= normas, preguntas y lo que llega al buzón =================
  function normas() {
    const R = S.reglas;
    const F = [['faq.seg.p', 'faq.seg.r'], ['faq.tier.p', T('faq.tier.r', HTML(cuandoTier(2)), HTML(cuandoTier(3)))],
      ['faq.vid.p', 'faq.vid.r'], ['faq.parar.p', 'faq.parar.r'], ['faq.pts.p', 'faq.pts.r'], ['faq.com.p', T('faq.com.r', maxCom())], ['faq.cod.p', 'faq.cod.r'],
      ['faq.tor.p', T('faq.tor.r', espMin(), num((R.torneo || {}).maxHoras || 4))], ['faq.lunes.p', 'faq.lunes.r'], ['faq.panel.p', 'faq.panel.r'],
      ['faq.propios.p', T('faq.propios.r', num(R.tope || 3))], ['faq.grupo.p', 'faq.grupo.r'], ['faq.streamer.p', 'faq.streamer.r']];
    return box('', 'flag', T('normas.t'), `<ul class="normas">${[1, 2, 3, 4, 5].map(i => `<li>${T('normas.' + i)}</li>`).join('')}</ul>
      ${F.map(([p, r]) => `<details class="faq"><summary>${T(p)}</summary><p>${hay(r) ? T(r) : r}</p></details>`).join('')}`);
  }
  const buzonMsgs = () => `<ul class="buzon-l">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<li><b>${T('buzon.' + i + '.t')}</b><span>«${T('buzon.' + i + '.m').replace(/\{([^}]+)\}/g, '<i>$1</i>')}»</span></li>`).join('')}</ul>
    <p class="note">${T('buzon.nota')}</p>`;
  function inscripcion() {
    return `<div class="insc">
      <div><b>${ico('book', 22)} ${T('insc.mira')}</b><ul>${[1, 2, 3].map(i => `<li>${T('insc.mira.' + i)}</li>`).join('')}</ul></div>
      <div><b>${ico('clock', 22)} ${T('insc.tarda')}</b><p>${T('insc.tarda.d')}</p></div>
      <div><b>${ico('flag', 22)} ${T('insc.no')}</b><p>${T('insc.no.d')}</p></div>
      <details class="faq insc-w"><summary>${T('insc.buzon')}</summary>${buzonMsgs()}</details>
      <div><b>${ico('up', 22)} ${T('insc.tier')}</b><p>${T('insc.tier.d')}</p></div>
    </div>`;
  }
  function pasos(n) {
    const s = S.yo && S.yo.solicitud || {};
    const P = [[T('pasos.enviada'), fecha(s.at)], [T('pasos.revision'), n === 1 ? T('pasos.mirando') : fecha(s.revisada)], [T('pasos.respuesta'), n === 1 ? T('pasos.cuando') : fecha(s.revisada)]];
    return `<ol class="pasos-r">${P.map(([t, d], i) => `<li class="${i < n ? 'ok' : i === n ? 'ahora' : ''}"><b>${t}</b><small>${d}</small></li>`).join('')}</ol>`;
  }
  // «Habla con el equipo»: sin ruta en el servidor todavía; de momento, el foro.
  const contacto = () => box('contacto', 'save', `${T('contacto.t')} <span class="chip prox-c">${T('gen.prox')}</span>`, `<p class="sub">${T('contacto.d')}</p><div class="row end"><a class="btn small" href="../comunidad/">${T('contacto.foro')}</a></div>`);

  // ================= vincular canales =================
  function vincBoxes() {
    const y = S.yo, C = y.canales || [], de = r => C.find(c => c.red === r), tw = de('twitch'), yt = de('youtube');
    const twId = y.twitch;
    const twBox = tw ? `<p>${T('vinc.conectado')}</p><div class="canales">${canalFila(tw, true)}</div>`
      : twId === 'prueba' ? `<p>${T('vinc.tw.prueba')}</p><input class="field" data-tw-prueba placeholder="login" maxlength="25" value="${esc(S.twPrueba)}"><button class="btn tw" data-act="tw">${logo('tw')} ${T('vinc.tw.btn')}</button>`
      : `<p>${T('vinc.tw.d')}</p><button class="btn tw" data-act="tw"${twId ? '' : ` disabled title="${TA('vinc.tw.no')}"`}>${logo('tw')} ${twId ? T('vinc.tw.btn') : T('vinc.tw.no')}</button>`;
    const ytP = S.yt && S.yt.hasta > ahora() ? S.yt : null;
    const ytBox = yt ? `<p>${T('vinc.conectado')}</p><div class="canales">${canalFila(yt, true)}</div>`
      : `<ol><li>${T('vinc.yt.1')}</li><li>${T('vinc.yt.2')}</li><li>${T('vinc.yt.3')}</li></ol>
        <input class="field" data-yt-canal placeholder="@tucanal" maxlength="120" value="${esc(S.ytCanal)}" autocomplete="off" spellcheck="false">
        ${ytP ? `<div class="verif"><span class="cod mono">${esc(ytP.codigo)}</span><button class="btn small" data-copiar="${esc(ytP.codigo)}">${T('gen.copiar')}</button><small class="sub">${T('vinc.yt.vale', dur(ytP.hasta - ahora()))}</small></div>
          <div class="row"><button class="btn yt" data-act="yt-comprobar">${logo('yt')} ${T('vinc.yt.comprobar')}</button><button class="btn tiny ghost" data-act="yt-prueba">${T('vinc.yt.otro')}</button></div>`
        : `<button class="btn yt" data-act="yt-prueba">${logo('yt')} ${T('vinc.yt.codigo')}</button>`}`;
    return `<div class="vinc">
      <section class="box"><div class="box-h"><h2>${logo('tw')} Twitch</h2></div>${twBox}</section>
      <section class="box"><div class="box-h"><h2>${logo('yt')} YouTube</h2></div>${ytBox}</section>
      <section class="box"><div class="box-h"><h2>${logo('tk')} TikTok</h2></div><p>${T('vinc.tk.d')}</p>
        <button class="btn tk" disabled title="${TA('vinc.tk.no')}">${logo('tk')} ${T('gen.prox')}</button></section>
    </div>`;
  }

  // ================= las vistas del programa =================
  function portada() {
    // (18-12-2026) La portada, una cabecera grande con los Pokémon andando y lo que da el programa en tres pastillas.
    const prom = [['stream', 'apoyo.menu.t'], ['trophy', 'apoyo.torneo.t'], ['friends', 'apoyo.gente.t']];
    return `<section class="cr-hero2"><div class="cr-hero-txt"><span class="kick">${T('html.marca')}</span><h1>${T('hero.t')}</h1>
        <p class="sub">${T('hero.sub')}</p>
        <div class="redes"><a class="btn gold big" href="#/entrar">${T('hero.entrar')}</a><a class="btn ghost big" href="#/comunidades">${T('hero.comunidades')}</a></div>
        <ul class="cr-prom">${prom.map(([i, k]) => `<li style="--ac:${acc(i)}"><span class="ic">${ico(i, 22)}</span>${T(k)}</li>`).join('')}</ul></div>
      <div class="cr-hero-art"><div class="mons" id="mons"></div><span class="suelo"></span></div></section>
      ${escaparate(true)}
      ${box('', 'flag', T('como.t'), `<div class="pasos">
        <div class="paso-c"><b>${T('como.1.t')}</b><span>${T('como.1.d')}</span></div>
        <div class="paso-c"><b>${T('como.2.t')}</b><span>${T('como.2.d')}</span></div>
        <div class="paso-c"><b>${T('como.3.t')}</b><span>${T('como.3.d')}</span></div></div>`)}
      ${apoyos(true)}
      ${escaparate(false)}${tiersHtml(0)}${normas()}${recomendados()}`;
  }
  function sinCanal() {
    const y = S.yo, C = y.canales || [], s = y.solicitud, espera = s && s.estado === 'rechazada' && s.desde && s.desde > ahora();
    return `<section class="box"><h1>${T('sc.hola', y.nombre || T('gen.jugador'))}</h1><p class="sub">${T('sc.sub')}</p></section>
      ${vincBoxes()}
      <section class="box" style="margin-top:18px"><div class="box-h"><h2>${ico('flag')} ${T('sol.t')}</h2></div>
        ${inscripcion()}
        <p class="sub">${T('sol.cuenta')}</p>
        <textarea class="field" data-sol-texto maxlength="300" placeholder="${TA('sol.ph')}">${esc(S.texto)}</textarea>
        <div class="row end"><button class="btn gold" data-act="solicitar"${C.length && !espera ? '' : ` disabled title="${TA(espera ? 'sol.espera' : 'sol.sinCanal', fecha(s && s.desde))}"`}>${T('sol.btn')}</button></div>
        ${C.length ? '' : `<p class="note">${T('sol.sinCanal')}</p>`}</section>
      <section class="box hazte"><div class="grow"><h2>${T('sc.solo.t')}</h2><p class="sub">${T('sc.solo.d')}</p></div><a class="btn gold" href="#/comunidades">${T('hero.comunidades')}</a></section>
      ${tiersHtml(0)}${normas()}`;
  }
  function revision() {
    const y = S.yo, s = y.solicitud || {};
    return `<section class="box"><div class="estado"><span class="reloj">⏳</span><div><h1>${T('rev.t')}</h1>
        <p class="sub" style="margin:0">${T('rev.sub', fecha(s.at))}</p></div></div>
        ${pasos(1)}
        <div class="canales" style="margin-top:12px">${canalesYo(false)}</div></section>
      ${box('', 'book', T('rev.saber'), inscripcion())}
      ${tiersHtml(0)}${normas()}`;
  }
  const motivoTxt = m => (!m ? T('rech.sinMotivo') : hay('motivo.' + m) ? T('motivo.' + m) : esc(m));
  function rechazada() {
    const s = S.yo.solicitud || {}, puede = !s.desde || s.desde <= ahora();
    return `<section class="box"><div class="estado"><span class="reloj">✋</span><div><h1>${T('rech.t')}</h1>
        <p class="sub" style="margin:0">${T('rech.sub', fecha(s.revisada))}</p></div></div>
        ${pasos(3)}
        <div class="motivo"><b>${T('rech.porque')}</b> ${motivoTxt(s.motivo)}.</div>
        <div class="row end"><button class="btn gold" data-act="repedir"${puede ? '' : ' disabled'}>${puede ? T('rech.otra') : T('rech.desde', fecha(s.desde))}</button></div>
        <p class="note">${T('rech.nota')}</p></section>
      ${box('', 'book', T('rev.saber'), inscripcion())}${normas()}`;
  }
  // Al aceptarle (o si el equipo le da el tier desde el panel): elige su código de creador, el de su comunidad.
  function eleccion() {
    const c = (S.elegido || '').trim().toUpperCase(), malo = !/^[A-Z0-9]{3,12}$/.test(c), L = S.libre;
    const cogido = !malo && L && L.q === c && L.cogido;
    const estado = malo ? `<div class="cc-est mal">${T('cc.malo')}</div>` : cogido ? `<div class="cc-est mal">${T('cc.cogido')}</div>`
      : L && L.q === c && !L.mirando ? `<div class="cc-est bien">${T('cc.libre', c)}</div>` : `<div class="cc-est">${T('cc.mirando')}</div>`;
    return `<div id="eleccion">${estado}
      <h3 class="h3">${T('cc.asi')}</h3>${comCard({ ...yoCre(), codigo: malo ? '…' : c, miembros: 0 }, 'muestra')}
      <div class="row end"><button class="btn gold" data-act="elegir"${malo || cogido ? ' disabled' : ''}>${T('cc.quedarme', malo ? '…' : c)}</button></div></div>`;
  }
  const eleccionBox = () => box('', 'user', T('cc.t'), `<p class="sub">${T('cc.sub')}</p>
    <input class="field mono cc-in" data-elegir maxlength="12" value="${esc(S.elegido)}" autocomplete="off" spellcheck="false" placeholder="TUCANAL">
    ${eleccion()}`);
  function aprobado() {
    return `<section class="box"><div class="estado"><span class="reloj">🎉</span><div><h1>${T('apr.t')}</h1>
        <p class="sub" style="margin:0">${T('apr.sub', HTML(`<span class="tierb t${tierN(S.yo.tier)}">${T('tier.n', tierN(S.yo.tier))}</span>`))}</p></div></div></section>
      ${eleccionBox()}`;
  }
  function dado() {
    const n = tierN(S.yo.tier);
    return `<section class="box"><div class="estado"><span class="reloj">🎁</span><div><h1>${T('dado.t', n)}</h1>
        <p class="sub" style="margin:0">${T('dado.sub', HTML(`<span class="tierb t${n}">${T('tier.n', n)}</span>`))}</p></div></div></section>
      ${eleccionBox()}
      ${box('canales', 'stream', T('dado.canales'), `<p class="sub">${T('dado.canales.d')}</p>${vincBoxes()}`)}
      ${box('', 'book', T('dado.tier'), `<p class="sub">${T('dado.tier.d')}</p>`)}`;
  }
  function panel(sec) {
    const tier = S.yo.tier;
    let cuerpo;
    if (sec === 'semana') cuerpo = `<div class="grid2"><div class="stack">${misiones()}${codigos()}</div><div class="stack">${tierMini()}${saldoMini()}${videosBox()}</div></div>`;
    else if (sec === 'crecer') cuerpo = `<div class="grid2"><div class="stack">${comunidadBox()}${metaCom()}${lock(2, hitos())}</div><div class="stack">${apoyos(false)}${topCreadores()}${enElJuego()}</div></div>${escaparate(false)}`;
    else if (sec === 'herr') cuerpo = `${estiloBox()}${miniaturas()}${overlays()}${pantallas()}<div class="grid2"><div class="stack">${prox('', 'cards', T('prox.ficha.t'), T('prox.ficha.d'))}${meta()}</div><div class="stack">${prox('', 'book', T('prox.ideas.t'), T('prox.ideas.d'))}${kit()}</div></div>`;
    else if (sec === 'comu') cuerpo = `${torneo()}<div class="grid2"><div class="stack">${prox('', 'fist', T('prox.supera.t'), T('prox.supera.d'))}</div><div class="stack">${lock(1, sorteos())}</div></div>`;
    else if (sec === 'tienda') cuerpo = `${tienda()}${puntosBox()}`;
    else cuerpo = `${subirBox()}${box('canales', 'stream', T('prog.canales'), `<p class="sub">${T('prog.canales.d')}</p>${vincBoxes()}`)}${tiersHtml(tierN(tier))}${puntosBox()}
      <div class="grid2"><div class="stack">${normas()}</div><div class="stack">${box('buzonm', 'book', T('insc.buzon'), buzonMsgs())}${contacto()}</div></div>`;
    return `${cabecera()}${tabs(sec)}${cuerpo}`;
  }
  function programa(sec) {
    if (!S.reglas) return S.errPub ? errorBox(T('err.reglas'), 'pub') : cargando();
    const v = vistaPrograma();
    if (v === 'cargando') return cargando();
    if (v === 'error') return errorBox(errTxt(S.errYo), 'yo');
    return { visitante: portada, sincanal: sinCanal, revision, rechazada, aprobado, dado }[v]?.() ?? panel(sec);
  }

  // ================= lo del jugador: las comunidades =================
  /** Una comunidad (Cre; con lo de GET /creators/mias si está en ella). modo: 'mia' · 'muestra' (su propia tarjeta) · normal. */
  function comCard(c, modo) {
    const mia = miaDe(c.codigo), unido = !!mia && mia.unido !== false, vivo = directoDe(c.codigo), propio = c.codigo === miCodigo();
    let boton = '';
    if (modo === 'muestra') boton = `<span class="btn small gold">${T('com.unirme')}</span>`;
    else if (propio) boton = `<span class="chip">${T('com.tuya')}</span>`;
    else if (S.sesion !== 'dentro') boton = `<a class="btn small gold" href="#/entrar">${T('com.unirme')}</a>`;
    else if (unido) boton = `<button class="btn small ${S.conf === 'salir:' + c.codigo ? 'rojo' : 'ghost'}" data-salir="${esc(c.codigo)}">${S.conf === 'salir:' + c.codigo ? T('com.salir.seguro') : T('com.salir')}</button>`;
    else boton = `<button class="btn small gold" data-unir="${esc(c.codigo)}"${lleno() ? ` disabled title="${TA('com.lleno', maxCom())}"` : ''}>${T('com.unirme')}</button>`;
    const ven = modo === 'mia' && mia ? ventajas(mia) : '';
    return `<div class="com-c${unido && modo !== 'muestra' ? ' mia' : ''}${vivo ? ' vivo' : ''}">${vivo ? `<span class="envivo">${T('gen.envivo')}</span>` : ''}
      <div class="com-h">${imgCre(c)}<div class="grow"><b>${esc(c.nombre)}</b><small>${logosCre(c)} ${Tn('com.enSu', c.miembros, num(c.miembros))}</small></div><span class="tierb t${tierN(c.tier)}">${T('tier.n', tierN(c.tier))}</span></div>
      <div class="com-cod">${T('com.codigo')} <b class="mono">${esc(c.codigo)}</b></div>
      ${ven ? `<div class="com-da">${T('com.teDa')}</div><ul class="com-v">${ven}</ul>` : ''}
      <div class="row end">${modo === 'muestra' ? '' : vivo && seguro(vivo.url) ? `<a class="btn small rojo" href="${esc(seguro(vivo.url))}" target="_blank" rel="noopener noreferrer">${T('gen.verDirecto')}</a>` : ''}${modo === 'muestra' ? '' : `<a class="btn small ghost" href="#/c/${esc(c.codigo)}">${T('gen.verPagina')}</a>`}${boton}</div></div>`;
  }
  /** Los códigos de una comunidad tuya que valen ahora: los de la semana y el extra (con un servidor de antes, sólo semana). */
  const codsDe = m => m.codigos && m.codigos.length ? m.codigos : m.semana && m.semana.code ? [m.semana] : [];
  function ventajas(m) {
    const L = [], R = S.reglas, p = R.premio || {};
    // (25-12-2026) Todos sus códigos que valen: los de la semana y el extra de la tienda, cada uno con lo que da.
    for (const k of codsDe(m)) L.push(`<li class="ven">${ico('ticket10', 20)}<span class="grow">${T(k.extra ? 'ven.codExtra' : 'ven.cod')}<small>${premioTxt(k.c || p.c, k.c ? k.t10 : p.t10)}${k.hasta ? ' · ' + T('cod.caduca', fecha(k.hasta)) : ''}</small>${k.canjeado ? '' : codTap(k.code, ' mini')}</span>${k.canjeado ? `<span class="chip">${T('ven.canjeado')}</span>` : `<small class="ven-d">${T('ven.canjeaJuego')}</small>`}</li>`);
    if (m.descuento && m.descuento > ahora()) L.push(`<li class="ven">${ico('closet', 20)}<span class="grow">${T('ven.desc', fecha(m.descuento))}</span></li>`);
    const t = m.torneo;
    if (t) {
      let txt, acc = '';
      if (t.apuntado) txt = t.mio === 'hecho' ? T('ven.tor.hecho') : t.mio === 'jugando' ? T('ven.tor.jugando') : t.mio === 'tarde' ? T('ven.tor.tarde') : T('ven.tor.dentro');
      else if (t.estado === 'abierto') { txt = T('ven.tor.abierto', T('crit.' + t.crit)); acc = botonApuntar(m.codigo); }
      else txt = T('ven.tor.marcha');
      L.push(`<li class="ven">${ico('trophy', 20)}<span class="grow">${txt}</span>${acc}</li>`);
    }
    return L.join('');
  }
  function botonApuntar(cod) {
    if (S.sesion !== 'dentro') return `<a class="btn small gold" href="#/entrar">${T('jug.apuntarme')}</a>`;
    if (cod === miCodigo()) return '';
    const m = miaDe(cod);
    if (m && m.torneo && m.torneo.apuntado) return `<span class="chip">${T('jug.apuntado')}</span>`;
    if (m && m.unido !== false) return `<button class="btn small gold" data-apuntar="${esc(cod)}">${T('jug.apuntarme')}</button>`;
    // (18-12-2026, el dueño: «que tengan que unirse a tu comunidad para entrar») Sin ser de su comunidad, primero unirse.
    return `<button class="btn small gold" data-unir="${esc(cod)}"${lleno() ? ` disabled title="${TA('com.lleno', maxCom())}"` : ''}>${T('com.unirme')}</button>`;
  }
  function recompensas() {
    const J = S.reglas.jugador || {}, rc = J.racha || [], p = S.reglas.premio || {};
    const racha = HTML(rc.map(([w, k, r]) => T('rec.racha.p', w, k === 'caja' ? cajaTxt(r) : T('racha.' + k))).join(', '));
    const R = [['ticket10', T('rec.cod.t'), T('rec.cod.d', premioTxt(p.c, p.t10), num(S.reglas.tope || 3))], ['closet', T('rec.desc.t'), T('rec.desc.d')],
      ['trophy', T('rec.tor.t'), T('rec.tor.d')], ['coin', T('rec.estar.t'), T('rec.estar.d', num(J.porHora), num(J.maxCom || 3))],
      ['heart', T('rec.racha.t'), T('rec.racha.d', racha)], ['flag', T('rec.meta.t'), T('rec.meta.d', cajaTxt((J.meta || {}).caja))]];
    return box('', 'star', T('rec.t'), `<div class="rec-g">${R.map(([i, t, d]) => `<div class="rec-c" style="--ac:${acc(i)}"><span class="mi">${ico(i, 34)}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
      <p class="note">${T('rec.buzon')}</p>`);
  }
  function premiosSemana() {
    const M = S.mias || {}, sem = M.semana || {}, J = S.reglas.jugador || {}, L = unidas(), rc = J.racha || [];
    const min = Math.floor((+sem.jugado || 0) / 60);
    const F = [['trophy', T('jug.mis.torneo'), sem.torneo ? 1 : 0, 1, T('gen.monedas', num(J.torneo)), T('jug.mis.torneo.d')],
      ['clock', T('jug.mis.hora'), Math.min(60, min), 60, T('gen.monedas', num((J.porHora || 0) * Math.max(1, L.length))), Tn('jug.mis.hora.d', L.length, num(J.porHora), L.length), ' min'],
      ['ticket10', T('jug.mis.canje'), Math.min(1, +M.canjes || 0), 1, T('jug.mis.canje.p'), T('jug.mis.canje.d', num(M.canjes || 0), num(M.tope || S.reglas.tope || 3))]];
    const mis = F.map(([i, t, h, n, pr, nota, u = '']) => { const ok = h >= n;
      return `<div class="mis${ok ? ' hecha' : ''}"><span class="mi">${ico(i, 28)}</span><div class="grow"><b>${t}</b>${nota ? `<small>${nota}</small>` : ''}${barra(h, n, ok)}</div>
        <span class="cuenta">${ok ? '✔ ' : `${num(h)}${u} / ${num(n)}${u} · `}${pr}</span></div>`; }).join('');
    const tope = rc.length ? rc[rc.length - 1][0] : 12;
    const rachas = L.map(c => { const r = +c.racha || 0, sig = rc.find(([w]) => w > r);
      return `<div class="racha">${imgCre(c)}<div class="grow"><b>${esc(c.nombre)} · ${Tn('jug.racha.sem', r, num(r))}</b>
        <div class="racha-p">${Array.from({ length: tope }, (_, i) => `<i class="${i < r ? 'on' : ''}${rc.some(([w]) => w === i + 1) ? ' pr' : ''}"></i>`).join('')}</div>
        <small>${sig ? T('jug.racha.sig', sig[0], sig[1] === 'caja' ? cajaTxt(sig[2]) : T('racha.' + sig[1])) : T('jug.racha.todas')}</small></div></div>`; }).join('');
    const metas = L.map(c => { const mt = c.meta || { hecho: 0, n: 0 }, ok = mt.n > 0 && mt.hecho >= mt.n;
      return `<div class="mis${ok ? ' hecha' : ''}">${imgCre(c, 'cara mi')}<div class="grow"><b>${T('jug.meta.fila', c.nombre, num(mt.n))}</b>${barra(mt.hecho, mt.n, ok)}</div>
        <span class="cuenta">${ok ? T('jug.meta.ok') : `${num(mt.hecho)} / ${num(mt.n)}`}</span></div>`; }).join('');
    return `<div class="grid2">${box('', 'flag', T('jug.premios'), `<p class="sub">${T('jug.premios.sub')}</p>${mis}`)}
      <div class="stack">${L.length ? box('', 'heart', T('jug.rachas'), `<p class="sub">${T('jug.rachas.sub')}</p>${rachas}`) + box('', 'friends', T('jug.metas'), `<p class="sub">${T('jug.metas.sub', cajaTxt((J.meta || {}).caja))}</p>${metas}`)
        : box('', 'heart', T('jug.rachas'), `<p class="sub">${T('jug.rachas.nada')}</p>`)}</div></div>`;
  }
  function torneosPub() {
    const L = (S.pub && S.pub.torneos) || [];
    return box('', 'trophy', T('jug.torneos'), `<p class="sub">${T('jug.torneos.sub', espMin())}</p>
      ${L.length ? `<ul class="meta-l">${L.map(t => { const c = t.creador || {}, m = miaDe(c.codigo), dentro = m && m.torneo && m.torneo.apuntado, ab = t.estado === 'abierto';
        const quedan = ab ? Math.max(0, (+t.hasta || 0) - ahora()) : 0;
        return `<li class="${ab ? 'tor-abierto' : ''}">${imgCre(c)}<span class="grow">${esc(c.nombre)} · ${T('crit.' + t.crit)}<small>${ab && quedan ? `<b class="tor-ab">${T('jug.tor.abierto', HTML(`<span data-hasta="${+t.hasta}">${mmss(quedan / 1000)}</span>`))}</b> · ` : ab ? `${T('jug.tor.yaPuede')} · ` : ''}${Tn('ov.tor.apuntados', t.apuntados, num(t.apuntados))}</small>
          <span class="row tor-pr"><span class="chip">${ico('flag', 14)} ${T('jug.tor.mision', num((S.reglas.jugador || {}).torneo))}</span><span class="chip${t.premio ? ' on' : ''}">${ico('trophy', 14)} ${t.premio ? T('jug.tor.premio') : T('jug.tor.sinPremio')}</span></span></span>
          <span class="row">${dentro ? `<span class="chip">${T('jug.dentro')}</span>` : ab ? botonApuntar(c.codigo) : ''}${directoDe(c.codigo) && seguro(directoDe(c.codigo).url) ? `<a class="btn tiny rojo" href="${esc(seguro(directoDe(c.codigo).url))}" target="_blank" rel="noopener noreferrer">${T('gen.verDirecto')}</a>` : ''}</span></li>`; }).join('')}</ul>`
        : `<p class="note">${T('jug.torneos.nada')}</p>`}`);
  }
  function unirseBox() {
    const B = S.busq, q = S.buscar.trim();
    let r = '';
    if (q.length >= 2) {
      if (B.q !== q || B.cargando) r = `<p class="note">${T('gen.buscando')}</p>`;
      else if (B.err) r = `<p class="note">${errTxt(B.err)}</p>`;
      else r = (B.lista || []).length ? `<div class="com-g">${B.lista.map(c => comCard(c)).join('')}</div>` : `<p class="note">${T('jug.buscar.nada')}</p>`;
    }
    return `<div id="unirse-r">${r}${S.sesion === 'dentro' && lleno() ? `<p class="note">${T('com.lleno', maxCom())}</p>` : ''}</div>`;
  }
  function comunidades() {
    if (!S.reglas) return S.errPub ? errorBox(T('err.reglas'), 'pub') : cargando();
    const dentro = S.sesion === 'dentro', L = unidas(), max = maxCom(), huecos = Math.max(0, max - L.length);
    const porCanjear = L.reduce((n, c) => n + codsDe(c).filter(k => !k.canjeado).length, 0), descs = L.filter(c => c.descuento && c.descuento > ahora()).length;
    const vivos = (S.pub && S.pub.directo) || [];
    const mias = !dentro ? box('', 'friends', T('jug.tus'), `<p class="sub">${S.sesion === 'anon' ? T('jug.anon') : T('jug.entra')}</p><div class="row"><a class="btn gold" href="#/entrar">${T('hero.entrar')}</a></div>`)
      : S.errMias && !S.mias ? errorBox(errTxt(S.errMias), 'yo')
      : !S.mias ? cargando()
      : `<section class="box"><div class="box-h"><h2>${ico('friends')} ${T('jug.tus')} <span class="n">${T('gen.deN', L.length, max)}</span></h2></div>
        <div class="com-g">${L.map(c => comCard(c, 'mia')).join('')}${Array.from({ length: huecos }, () => `<div class="com-c hueco"><b>${T('jug.hueco')}</b><small>${T('jug.hueco.d')}</small></div>`).join('')}</div></section>`;
    return `<section class="cr-hero2 com"><div class="cr-hero-txt"><span class="kick">${T('html.comunidades')}</span><h1>${T('jug.t')}</h1>
        <p class="sub">${T('jug.sub', max)}</p>
        <div class="row" style="margin-top:16px">${porCanjear ? `<span class="chip on">${ico('ticket10', 16)} ${Tn('jug.porCanjear', porCanjear, porCanjear)}</span>` : ''}${descs ? `<span class="chip on">${ico('closet', 16)} ${Tn('jug.descs', descs, descs)}</span>` : ''}</div></div>
      <div class="cr-hero-art"><div class="mons" id="mons"></div><span class="suelo"></span></div></section>
      ${recompensas()}
      ${dentro && S.mias ? premiosSemana() : ''}
      ${mias}
      <section class="box"><div class="box-h"><h2>${ico('user')} ${T('jug.unirte')}</h2></div>
        <p class="sub">${T('jug.unirte.sub')}</p>
        <input class="field" data-buscar placeholder="${TA('jug.buscar.ph')}" value="${esc(S.buscar)}" autocomplete="off" maxlength="40">
        ${unirseBox()}</section>
      ${vivos.length ? box('', 'stream', `${T('esc.vivo')} <span class="n">${num(vivos.length)}</span>`, `<div class="com-g">${vivos.map(c => comCard(c)).join('')}</div>`) : ''}
      ${torneosPub()}
      ${box('', 'friends', T('jug.todas'), (S.pub && S.pub.top || []).length ? `<div class="com-g">${S.pub.top.map(c => comCard(c)).join('')}</div>` : `<p class="note">${T('esc.nadie')}</p>`)}
      ${recomendados()}
      <section class="box hazte"><div class="grow"><h2>${T('jug.hazte.t')}</h2>
        <p class="sub">${T('jug.hazte.d')}</p></div>
        <a class="btn gold" href="#/">${S.yo && S.yo.tier > 0 ? T('jug.hazte.panel') : T('jug.hazte.btn')}</a></section>`;
  }
  // «Vídeos recomendados» (los que pagan con puntos en la tienda): al final de la página de visitantes y de comunidades.
  function recomendados() {
    const L = ((S.pub && S.pub.recomendados) || []).filter(v => seguro(v.url));
    return box('recom', 'stream', T('recom.t'), L.length ? `<div class="vid-g">${L.map(v => `<a class="vid-c" href="${esc(seguro(v.url))}" target="_blank" rel="noopener noreferrer">
        <span class="vid-m">${imgSegura(v.miniatura) ? `<img src="${esc(imgSegura(v.miniatura))}" alt="" loading="lazy">` : ''}${logo(RED[v.red] || 'yt')}</span>
        <b>${esc(v.titulo)}</b><small>${esc(v.creador && v.creador.nombre)} · ${T('vid.tipo.' + (v.tipo || 'video'))} · ${Tn('vid.visitas', v.vistas, num(v.vistas))}</small></a>`).join('')}</div>`
      : `<p class="note">${T('recom.nada')}</p>`);
  }

  // ================= la página pública de un creador =================
  function perfil(cod) {
    const P = S.perfil && S.perfil.codigo === cod ? S.perfil : null;
    if (!P || (P.cargando && !P.data)) return cargando();
    if (P.err && !P.data) return P.err.code === 404 ? `<section class="box"><div class="estado"><span class="reloj">🔍</span><div><h1>${T('perfil.no')}</h1><p class="sub" style="margin:0">${T('perfil.no.d', cod)}</p></div></div><div class="row end"><a class="btn gold" href="#/comunidades">${T('hero.comunidades')}</a></div></section>` : errorBox(errTxt(P.err), 'perfil');
    const c = P.data, v = directoDe(c.codigo), m = miaDe(c.codigo), unido = !!m && m.unido !== false, propio = c.codigo === miCodigo();
    const canales = (c.canales || []).map(x => `<span class="canal ${RED[x.red] || ''}">${logo(RED[x.red] || 'yt')} ${fueraA(x.url, esc(x.nombre || x.url))}</span>`).join('');
    const ver = v && seguro(v.url) ? `<a class="btn rojo" href="${esc(seguro(v.url))}" target="_blank" rel="noopener noreferrer">${T('gen.verDirecto')}</a>`
      : (c.canales || []).find(x => seguro(x.url)) ? `<a class="btn ghost" href="${esc(seguro(c.canales.find(x => seguro(x.url)).url))}" target="_blank" rel="noopener noreferrer">${T('perfil.canal')}</a>` : '';
    const unir = propio ? `<span class="chip">${T('com.tuya')}</span>` : S.sesion !== 'dentro' ? `<a class="btn small gold" href="#/entrar">${T('com.unirme')}</a>`
      : unido ? `<span class="chip">${T('perfil.estas')}</span><button class="btn tiny ${S.conf === 'salir:' + c.codigo ? 'rojo' : 'ghost'}" data-salir="${esc(c.codigo)}">${S.conf === 'salir:' + c.codigo ? T('com.salir.seguro') : T('com.salir')}</button>`
      : `<button class="btn small gold" data-unir="${esc(c.codigo)}"${lleno() ? ` disabled title="${TA('com.lleno', maxCom())}"` : ''}>${T('com.unirme')}</button>`;
    // (28-12-2026) Todos los que valen, como en ventajas(): los de la semana y el extra (antes, aquí sólo uno).
    const cods = m ? codsDe(m) : [];
    const codCaja = k => `<div class="code-c tiene"><div class="t">${T(k.extra ? 'ven.codExtra' : 'ven.cod')}</div>${k.canjeado ? `<span class="cod mono tapado">${esc(k.code)}</span><div class="uso">${T('ven.canjeado')}</div>` : codTap(k.code) + PULSA()}
        <div class="uso">${T('ov.m.libres', num(Math.max(0, (k.max || 0) - (k.usos || 0))))}${k.hasta ? ' · ' + T('cod.caduca', fecha(k.hasta)) : ''}</div>${premioChips(k.c ? { c: k.c, t10: k.t10 } : S.reglas && S.reglas.premio)}</div>`;
    const codBox = box('', 'ticket10', T('perfil.codigo'), cods.length ? `<div class="stack">${cods.map(codCaja).join('')}</div><p class="note">${T('ven.canjeaJuego')}</p>`
      : `<p class="sub">${c.tier >= 2 ? (unido ? T('perfil.codigo.aun') : T('perfil.codigo.unete')) : T('perfil.codigo.t1')}</p>`);
    const t = c.torneo;
    const torBox = box('', 'trophy', T('perfil.torneo', c.nombre), !t ? `<p class="sub">${T('perfil.torneo.no')}</p>`
      : t.estado === 'abierto' ? `<p class="sub">${Math.max(0, (+t.hasta || 0) - ahora()) ? T('perfil.torneo.ab', HTML(`<b data-hasta="${+t.hasta}">${mmss(Math.max(0, (+t.hasta || 0) - ahora()) / 1000)}</b>`), T('crit.' + t.crit)) : T('perfil.torneo.ab0', T('crit.' + t.crit))} · ${Tn('ov.tor.apuntados', t.apuntados, num(t.apuntados))}</p>
        <div class="row">${m && m.torneo && m.torneo.apuntado ? `<span class="chip">${T('jug.apuntado')}</span>` : botonApuntar(c.codigo)}${v && seguro(v.url) ? `<a class="btn small rojo" href="${esc(seguro(v.url))}" target="_blank" rel="noopener noreferrer">${T('gen.verDirecto')}</a>` : ''}</div>`
      : `<p class="sub">${T('perfil.torneo.marcha', T('crit.' + t.crit), num(t.apuntados))}</p>${m && m.torneo && m.torneo.apuntado ? `<p class="note">${m.torneo.mio === 'hecho' ? T('ven.tor.hecho') : m.torneo.mio === 'tarde' ? T('ven.tor.tarde') : T('ven.tor.dentro')}</p>` : ''}
        <p class="note">${t.premio ? T('jug.tor.premio') : T('jug.tor.sinPremio')}</p>`);
    const vids = (c.videos || []).filter(x => seguro(x.url));
    const vidBox = box('', 'stream', T('perfil.videos'), vids.length ? vids.map(x => { const k = RED[x.red] || 'yt';
      return `<div class="canal ${k} vid">${logo(k)}<span class="grow"><b>${T('vid.tipo.' + (x.tipo || 'video'))}</b> · ${fueraA(x.url, esc(x.titulo))}<small>${fecha(x.at)} · ${Tn('vid.visitas', x.vistas, num(x.vistas))}</small></span></div>`; }).join('') : `<p class="note">${T('perfil.videos.no')}</p>`);
    return `<section class="box cr-cab t${tierN(c.tier)}"><div class="yo-cab">${imgCre(c, 'av cara')}
        <div class="q"><h1>${esc(c.nombre)}</h1><div class="row" style="margin:0 0 8px"><span class="tierb t${tierN(c.tier)}">${T('tier.creador', tierN(c.tier))}</span>${v ? `<span class="envivo quieto">${T('gen.envivo')}</span>` : ''}${c.desde ? `<span class="chip">${T('perfil.desde', fecha(c.desde))}</span>` : ''}</div>
          <div class="canales">${canales}</div></div>
        <div class="semana">${ver}</div></div></section>
      <div class="grid2"><div class="stack">
        ${box('', 'friends', T('perfil.unete'), `<p class="sub">${T('perfil.unete.d', maxCom(), unidas().length)}</p>
          <div class="verif cc"><span class="cod mono">${esc(c.codigo)}</span>${unir}</div>
          <div class="stats3"><div><b>${num(c.miembros)}</b><small>${T('perfil.miembros')}</small></div></div>
          ${m && m.descuento && m.descuento > ahora() ? `<div class="premio-l"><span class="chip">${ico('closet', 16)} ${T('ven.desc', fecha(m.descuento))}</span></div>` : ''}`)}
        ${codBox}${torBox}</div>
      <div class="stack">${vidBox}${prox('', 'fist', T('prox.supera.pub', c.nombre), T('prox.supera.d'))}</div></div>`;
  }

  // ================= entrar =================
  function entrar() {
    if (S.sesion === 'dentro') return `<section class="box"><p class="sub">${T('entrar.ya')}</p><div class="row"><a class="btn gold" href="#/">${T('entrar.ir')}</a></div></section>`;
    if (LOCAL) return box('', 'user', T('entrar.t'), `<p class="sub">${T('entrar.local')}</p>`);
    return `<section class="box entrar"><div class="box-h"><h2>${ico('user')} ${T('entrar.t')}</h2></div>
      <p class="sub">${T('entrar.sub')}</p>
      ${S.sesion === 'anon' ? `<div class="aviso">${T('entrar.anon')}</div>` : ''}
      <form class="form" data-form="entrar"><label>${T('entrar.apodo')}</label><input class="field" name="nombre" autocomplete="username" required maxlength="16">
        <label>${T('entrar.clave')}</label><input class="field" name="clave" type="password" autocomplete="current-password" required>
        <div class="row"><button class="btn gold grow">${T('entrar.btn')}</button></div><p class="err" data-err></p></form>
      <div class="row"><button class="btn google grow" data-act="google">${T('entrar.google')}</button></div>
      <p class="note">${T('entrar.noCuenta')} <a href="../">${T('entrar.juego')}</a></p></section>`;
  }

  // ---------------- pintar ----------------
  function pintarYo() {
    const el = $('#yo'); if (!el) return;
    if (S.sesion === 'cargando') el.innerHTML = '<span class="pill">…</span>';
    else if (S.sesion === 'dentro') {
      const n = (S.yo && S.yo.nombre) || T('gen.tu');
      el.innerHTML = `<span class="pill yo"><img class="cara" src="${esc(S.yo && S.yo.tier > 0 ? fotoYo() : cara(n))}" data-n="${esc(n)}" width="28" height="28" style="border-radius:50%" alt=""><span translate="no">${esc(n)}</span></span>${LOCAL ? '' : `<button class="btn tiny ghost" data-act="salir">${T('gen.salir')}</button>`}`;
    } else el.innerHTML = `<a class="btn small" href="#/entrar">${T('gen.entrar')}</a>`;
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === ruta().v));
  }
  function pintar() {
    const r = ruta();
    pintarYo();
    let html;
    try {
      html = r.v === 'perfil' ? perfil(r.codigo) : r.v === 'comunidades' ? comunidades() : r.v === 'entrar' ? entrar() : programa(r.sec);
    } catch (e) {
      console.error(e);
      html = errorBox(T('err.pintar'), 'todo');
    }
    $('#main').innerHTML = (S.avisoInicio ? `<section class="box aviso-baja"><b>${S.avisoInicio}</b></section>` : '') + html;
    if ($('#mons')) mons();
    pintarMini();
    cadenas();
  }
  /** Repinta sin mover la página. */
  function repintar() { const y = scrollY; pintar(); scrollTo(0, y); }
  // (Lo que se pone al día solo no repinta mientras escribe o elige algo: espera a que salga del campo.)
  let pendiente = false;
  const ocupado = () => { const a = document.activeElement; return !!(a && a.closest && a.closest('#main') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
  function repintarSuave() { if (ocupado()) { pendiente = true; return; } repintar(); }
  document.addEventListener('focusout', () => setTimeout(() => { if (pendiente && !ocupado()) { pendiente = false; repintar(); } }, 50));
  const ro = window.ResizeObserver ? new ResizeObserver(es => es.forEach(e => cadena(e.target))) : null;
  function cadena(l) {
    const w = l.offsetWidth, h = l.offsetHeight;
    l.style.setProperty('--a', (Math.atan2(h, w) * 180 / Math.PI).toFixed(2) + 'deg');
    l.style.setProperty('--l', Math.round(Math.hypot(w, h) + 40) + 'px');
  }
  function cadenas() { for (const l of document.querySelectorAll('.lock')) { cadena(l); if (ro) ro.observe(l); } }
  const pintarEn = (id, html) => { const el = $('#' + id); if (el) el.outerHTML = html; };
  function toast(t, cls = '') {
    const el = document.createElement('div');
    el.className = 'toast' + (cls ? ' ' + cls : ''); el.innerHTML = t;
    $('#toasts').append(el); setTimeout(() => el.remove(), 3200);
  }
  // Sin foto (o si no carga): la silueta.
  document.addEventListener('error', e => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.classList.contains('cara') && !t.dataset.sil) { t.dataset.sil = '1'; t.src = cara(t.dataset.n || ''); }
  }, true);

  // Tres Pokémon andando en la portada (las hojas de fondo.json, como el fondo de la guía).
  let monsT = 0, fondoJ = null;
  async function mons() {
    const caja = $('#mons'); if (!caja) return;
    let data = [];
    try { data = await (fondoJ || (fondoJ = fetch('../assets/pages/fondo.json').then(r => r.json()))); } catch (e) { fondoJ = null; return; }
    if (caja !== $('#mons')) return;
    const pick = [25, 133, 447].map(d => data.find(x => x[0] === d)).filter(Boolean), t0 = performance.now(), id = ++monsT;
    const cvs = pick.map(([d, w, h, , , , du]) => {
      const c = document.createElement('canvas'), Sc = 5; c.width = w * Sc; c.height = h * Sc; c.style.width = '33%'; c.style.maxWidth = w * Sc + 'px'; c.style.imageRendering = 'pixelated';
      const im = new Image(); im.src = `../assets/pokemon/${d}/Walk.png`; caja.append(c);
      return { c, ctx: c.getContext('2d'), im, w, h, du, tot: du.reduce((a, b) => a + b, 0), Sc };
    });
    const step = now => {
      if (id !== monsT || !document.body.contains(caja)) return;
      for (const s of cvs) {
        if (!s.im.complete || !s.im.naturalWidth) continue;
        let f = Math.floor((now - t0) / (1000 / 60)) % s.tot, fr = 0;
        while (f >= s.du[fr]) f -= s.du[fr++];
        s.ctx.imageSmoothingEnabled = false; s.ctx.clearRect(0, 0, s.c.width, s.c.height);
        s.ctx.drawImage(s.im, fr * s.w, 0, s.w, s.h, 0, 0, s.w * s.Sc, s.h * s.Sc);
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ================= acciones =================
  /** Hace algo con el servidor: el botón, desactivado mientras; el fallo, en un aviso. */
  async function hacer(b, fn, ctx) {
    if (b) b.disabled = true;
    try { await fn(); } catch (e) { console.warn(e); toast(errTxt(e, ctx), 'mal'); } finally { if (b && b.isConnected) b.disabled = false; }
  }
  /** Lo que no tiene vuelta atrás: el primer toque pregunta («¿Seguro?») y el segundo, en 5 s, lo hace. */
  function confirmar(clave, fn) {
    if (S.conf === clave && ahora() - S.confAt < 5000) { S.conf = null; return fn(); }
    S.conf = clave; S.confAt = ahora(); repintar();
    setTimeout(() => { if (S.conf === clave && ahora() - S.confAt >= 4900) { S.conf = null; repintar(); } }, 5000);
    return null;
  }
  const ACT = {
    reintentar: async b => {
      const q = b.dataset.que;
      if (q === 'todo') { location.reload(); return; }
      if (q === 'meta') { S.meta = null; pintarEn('meta', meta()); await cargarMeta(); pintarEn('meta', meta()); return; }
      if (q === 'perfil') { const r = ruta(); if (r.codigo) { S.perfil = null; repintar(); await cargarPerfil(r.codigo); } }
      else if (q === 'pub') { S.errPub = null; repintar(); await cargarPublico(); }
      else { S.errYo = null; S.errMias = null; repintar(); await cargarMio(); }
      repintar();
    },
    salir: async () => { try { if (S.fb) await S.fb.auth().signOut(); } catch (e) { /* nada */ } },
    google: async () => { try { await fbInit(); await S.fb.auth().signInWithPopup(new S.fb.auth.GoogleAuthProvider()); } catch (e) { toast(T('entrar.googleMal'), 'mal'); } },
    tw: () => {
      const id = S.yo && S.yo.twitch;
      if (id === 'prueba') {   // (en este ordenador: Twitch de mentira, con el login que se escriba)
        const l = (S.twPrueba || '').trim().toLowerCase();
        if (!/^[a-z0-9_]{3,25}$/.test(l)) return toast(T('vinc.tw.pruebaMal'), 'mal');
        return hacer(null, async () => { await post('/creators/twitch', { token: 'prueba:' + l }); toast(T('vinc.ok', 'Twitch'), 'ok'); await recargarMio(); }, 'tw');
      }
      if (!id || !/^[a-z0-9]{10,64}$/i.test(id)) return toast(T('vinc.tw.no'), 'mal');
      const st = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
      try { sessionStorage.setItem('pscr.tw', st); } catch (e) { /* nada */ }
      const u = new URL('https://id.twitch.tv/oauth2/authorize');
      u.search = new URLSearchParams({ response_type: 'token', client_id: id, redirect_uri: 'https://pokesurvivor.com/creators/', scope: '', state: st, force_verify: 'true' }).toString();
      location.href = u.href;
    },
    'yt-prueba': b => hacer(b, async () => {
      const c = (S.ytCanal || '').trim();
      if (c.length < 3) { toast(T('vinc.yt.escribe'), 'mal'); return; }
      const r = await post('/creators/youtube/prueba', { canal: c });
      S.yt = { codigo: r.codigo, canal: r.canal, hasta: +r.hasta || ahora() + 30 * 60e3 };
      repintar();
    }, 'yt'),
    'yt-comprobar': b => hacer(b, async () => { await post('/creators/youtube/comprobar'); S.yt = null; toast(T('vinc.ok', 'YouTube'), 'ok'); await recargarMio(); }, 'yt'),
    'quitar-canal': b => confirmar('quitar:' + b.dataset.red, () => hacer(b, async () => { await post('/creators/quitar', { red: b.dataset.red }); await recargarMio(); })),
    solicitar: b => hacer(b, async () => { await post('/creators/solicitar', { texto: (S.texto || '').trim().slice(0, 300), lang: LANG }); S.repedir = false; toast(T('sol.ok'), 'ok'); await recargarMio(); scrollTo(0, 0); }, 'sol'),
    repedir: () => { S.repedir = true; repintar(); scrollTo(0, 0); },
    elegir: b => hacer(b, async () => {
      const c = (S.elegido || '').trim().toUpperCase();
      await post('/creators/comunidad', { codigo: c });
      toast(T('cc.ok', c), 'ok'); await cargarMio(); ir('#/crecer');
    }, 'cc'),
    recoger: b => hacer(b, async () => { const r = await post('/creators/codigo', { n: +b.dataset.n }); toast(r && r.codigo && r.codigo.code ? T('cod.ok', r.codigo.code) : T('cod.ok2'), 'ok'); await recargarMio(); }, 'cod'),
    compra: b => {
      const k = b.dataset.k;
      return confirmar('compra:' + k, () => hacer(b, async () => {
        const body = { k };
        if (k === 'video') body.video = S.videoSel || ((S.yo.videos || []).find(v => v.cuenta !== false && v.id) || {}).id;
        const r = await post('/creators/tienda', body);
        if (r && r.code) S.compras[k] = r.code;
        toast(T('tienda.ok', T('tienda.' + k + '.t')), 'ok');
        await recargarMio();
      }, 'tienda'));
    },
    'tor-abrir': b => hacer(b, async () => { const k = S.yo.tier >= 3 ? S.torClave.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
      if (k && k.length < 3) { toast(T('err.clave'), 'mal'); return; }
      const r = await post('/creators/torneo/abrir', { crit: S.torCrit, ...(k ? { clave: k } : {}) }); if (r && r.torneo) S.yo.torneo = r.torneo; S.torNuevo = false; toast(T('tor.abierto.ok', espMin()), 'ok'); await recargarMio(); }, 'tor'),
    'tor-empezar': b => hacer(b, async () => { const r = await post('/creators/torneo/empezar'); if (r && r.torneo) S.yo.torneo = r.torneo; toast(T('tor.empezado'), 'ok'); await recargarMio(); }, 'tor'),
    'tor-cancelar': b => confirmar('tor-cancelar', () => hacer(b, async () => { await post('/creators/torneo/cancelar'); toast(T('tor.cancelado'), 'ok'); await recargarMio(); }, 'tor')),
    'tor-acabar': b => confirmar('tor-acabar', () => hacer(b, async () => { const r = await post('/creators/torneo/acabar'); if (r && r.torneo) S.yo.torneo = r.torneo; toast(T('tor.acabado'), 'ok'); await recargarMio(); }, 'tor')),
    'tor-quitar': b => hacer(b, async () => { const r = await post('/creators/torneo/quitar', { uid: b.dataset.uid }); if (r && r.torneo) S.yo.torneo = r.torneo; repintar(); }, 'tor'),
    'tor-nuevo': () => { S.torNuevo = true; pintarEn('torneo', torneo()); },
    'ov-nueva': b => confirmar('ov-nueva', () => hacer(b, async () => { const r = await post('/creators/overlay/nueva'); if (r && r.overlay && S.yo.comunidad) S.yo.comunidad.overlay = r.overlay; S.ov = null; toast(T('ov.clave.ok'), 'ok'); repintar(); cargarOv().then(repintarSuave); })),
    alerta: () => { const a = $('#alerta'); if (!a) return; a.classList.remove('sale', 'fija'); void a.offsetWidth; a.classList.add('sale'); },
    'bajar-mini': () => { const cv = $('#miniCv'); if (!cv) return; cv.toBlob(bl => { if (!bl) return; const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'miniatura-pokesurvivor.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act],[data-sec],[data-subir],[data-apuntar],[data-cara],[data-pant],[data-dis],[data-unir],[data-salir],[data-meta],[data-esc],[data-copiar]');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.act && ACT[d.act]) { e.preventDefault(); ACT[d.act](b); }
    else if (d.sec) {
      const abajo = !b.classList.contains('crtab'), ancla = d.ancla;
      ir('#/' + d.sec, () => { if (ancla) bajarA('#' + ancla); else if (abajo) bajarA('.crtabs'); });
    }
    else if (d.subir) ir('#/prog', () => bajarA('#subir'));
    else if (d.cara !== undefined) { MINI.cara = +d.cara; pintarEn('caras', carasBox()); pintarMini(); }
    else if (d.pant) { S.pantSel = d.pant; pintarEn('pant', pantallas()); }
    else if (d.dis !== undefined) { S.estilo = { ...est(), dis: d.dis }; repintar(); guardarEstilo(); }
    else if (d.apuntar) hacer(b, async () => {
      const cod = d.apuntar, nueva = !miaDe(cod) || miaDe(cod).unido === false;
      await post('/creators/torneo/apuntarse', { codigo: cod, v: 3 });
      toast(nueva ? T('jug.apuntado.nueva') : T('jug.apuntado.ok'), 'ok');
      await cargarMio(); repintar();
    }, 'jug');
    else if (d.unir) hacer(b, async () => { await post('/creators/unirse', { codigo: d.unir }); toast(T('com.unido.ok'), 'ok'); await cargarMio(); repintar(); }, 'com');
    else if (d.salir) confirmar('salir:' + d.salir, () => hacer(b, async () => { await post('/creators/salir', { codigo: d.salir }); toast(T('com.salido.ok'), 'ok'); await cargarMio(); repintar(); }, 'com'));
    else if (d.meta) { S.metaTab = d.meta; pintarEn('meta', meta()); }
    else if (d.esc) { S.escTab = d.esc; pintarEn('escap', escaparate(false)); }
    else if (d.copiar) {
      (navigator.clipboard ? navigator.clipboard.writeText(d.copiar) : Promise.reject()).then(() => toast(b.classList.contains('tapado') ? T('gen.codCopiado') : T('gen.copiado'), 'ok'), () => toast(esc(d.copiar)));
      if (b.classList.contains('tapado')) { b.classList.remove('copiado'); void b.offsetWidth; b.classList.add('copiado'); }
    }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.cod.tapado[data-copiar]')) { e.preventDefault(); e.target.click(); } });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.hasAttribute && t.hasAttribute('data-caras')) { addCaras(t.files || []); t.value = ''; return; }
    if (t.dataset && t.dataset.ov) { OV[t.dataset.ov][t.name] = t.value; pintarEn('ovs', overlays()); cadenas(); return; }
    if (t.hasAttribute && t.hasAttribute('data-tor-crit')) S.torCrit = t.value === 'dano' ? 'dano' : 'tiempo';
    if (t.hasAttribute && t.hasAttribute('data-video-sel')) S.videoSel = t.value;
  });
  let buscarT = 0, libreT = 0;
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.hasAttribute('data-tor-clave')) { S.torClave = t.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); return; }
    if (t.hasAttribute('data-buscar')) {
      S.buscar = t.value; clearTimeout(buscarT);
      const q = S.buscar.trim();
      if (q.length < 2) { pintarEn('unirse-r', unirseBox()); return; }
      buscarT = setTimeout(async () => {
        S.busq = { q, cargando: true }; pintarEn('unirse-r', unirseBox());
        try { const r = await get('/creators/buscar?q=' + encodeURIComponent(q), false); if (S.buscar.trim() === q) S.busq = { q, lista: r.lista || [] }; }
        catch (err) { if (S.buscar.trim() === q) S.busq = { q, err }; }
        pintarEn('unirse-r', unirseBox());
      }, 350);
      return;
    }
    if (t.hasAttribute('data-elegir')) {
      S.elegido = t.value; clearTimeout(libreT);
      const c = S.elegido.trim().toUpperCase();
      if (/^[A-Z0-9]{3,12}$/.test(c)) {
        S.libre = { q: c, mirando: true };
        // (¿Lo tiene ya otro creador? Lo mira la búsqueda pública; el servidor lo vuelve a mirar al elegirlo.)
        libreT = setTimeout(async () => {
          try { const r = await get('/creators/buscar?q=' + encodeURIComponent(c), false); if (S.elegido.trim().toUpperCase() === c) S.libre = { q: c, cogido: (r.lista || []).some(x => x.codigo === c) }; }
          catch (err) { if (S.elegido.trim().toUpperCase() === c) S.libre = { q: c }; }
          pintarEn('eleccion', eleccion());
        }, 400);
      }
      pintarEn('eleccion', eleccion()); return;
    }
    if (t.hasAttribute('data-yt-canal')) { S.ytCanal = t.value; return; }
    if (t.hasAttribute('data-tw-prueba')) { S.twPrueba = t.value; return; }
    if (t.hasAttribute('data-sol-texto')) { S.texto = t.value; return; }
    const fe = t.closest('[data-form="estilo"]');
    if (fe) {
      const viejo = est().c1;
      S.estilo = { c1: fe.c1.value, c2: fe.c2.value, dex: +fe.dex.value || 448, dis: fe.dis.value };
      if (MINI.color === viejo) MINI.color = S.estilo.c1;
      pintarEn('ovs', overlays()); pintarEn('pant', pantallas());
      if (t.name === 'c1' || t.name === 'dex') { if (t.name === 'dex') MINI.poke = S.estilo.dex; pintarEn('mini', miniaturas()); pintarMini(); }
      cadenas(); guardarEstilo(); return;
    }
    const f = t.closest('[data-form="mini"]');
    if (!f || t.type === 'file') return;
    const antes = MINI.formato;
    for (const el of f.elements) if (el.name) MINI[el.name] = el.name === 'poke' ? +el.value : el.value;
    if (MINI.formato !== antes) pintarEn('mini', miniaturas());
    pintarMini();
  });
  // Arrastrar una carpeta (o fotos) con sus caras.
  document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('[data-drop]'); if (d) { e.preventDefault(); d.classList.add('sobre'); } });
  document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('[data-drop]'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('sobre'); });
  document.addEventListener('drop', async e => {
    const d = e.target.closest && e.target.closest('[data-drop]'); if (!d) return;
    e.preventDefault(); d.classList.remove('sobre');
    const ents = [...(e.dataTransfer.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), files = [...e.dataTransfer.files], out = [];
    if (ents.length) for (const en of ents) await leerEntrada(en, out); else out.push(...files);
    addCaras(out);
  });
  document.addEventListener('animationend', e => { if (e.target.classList && e.target.classList.contains('alerta')) { e.target.classList.remove('sale'); e.target.classList.add('fija'); } });
  document.addEventListener('submit', async e => {
    const f = e.target.closest('form');
    if (!f) return;
    e.preventDefault();
    if (f.dataset.form === 'entrar') {
      const n = f.elements.nombre.value.trim(), c = f.elements.clave.value;
      try {
        await fbInit();
        const email = [...new TextEncoder().encode(n.toLowerCase())].map(x => x.toString(16).padStart(2, '0')).join('') + '@' + NAME_DOMAIN;
        await S.fb.auth().signInWithEmailAndPassword(email, c);
      } catch (err) { const m = f.querySelector('[data-err]'); if (m) m.textContent = T('entrar.mal').replace(/<[^>]*>/g, ''); }
    }
  });

  // ---------------- Twitch: la vuelta del inicio de sesión (OAuth implícito: el token llega en el #) ----------------
  function twitchVuelta() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ''));
    const tok = h.get('access_token'), err = QS.get('error') || h.get('error');
    if (!tok && !err) return;
    const st = h.get('state') || QS.get('state') || '';
    let esperado = '';
    try { esperado = sessionStorage.getItem('pscr.tw') || ''; sessionStorage.removeItem('pscr.tw'); } catch (e) { /* nada */ }
    // (El token fuera de la barra de direcciones y del historial, ya.)
    history.replaceState(null, '', location.pathname + '#/prog');
    if (err) { S.avisoInicio = T('vinc.tw.cancelado'); return; }
    if (!esperado || st !== esperado) { S.avisoInicio = T('vinc.tw.mal'); return; }
    if (/^[A-Za-z0-9]{20,64}$/.test(tok)) S.twPendiente = tok;
  }
  let twMandando = false;
  async function twitchMandar() {
    if (twMandando || !S.twPendiente || S.sesion !== 'dentro') return;
    twMandando = true;
    const tok = S.twPendiente; S.twPendiente = '';
    try { await post('/creators/twitch', { token: tok }); S.avisoInicio = ''; toast(T('vinc.ok', 'Twitch'), 'ok'); await cargarMio(); }
    catch (e) { S.avisoInicio = errTxt(e, 'tw'); }
    twMandando = false;
    repintar();
  }

  // ---------------- en este ordenador: cuentas de prueba ----------------
  function selectorPrueba() {
    const el = document.createElement('div');
    el.className = 'prueba';
    const hayYa = CUENTAS_PRUEBA.some(c => c[0] === TEST_TOKEN);
    el.innerHTML = `<label>Cuenta de prueba <small>(sólo en este ordenador)</small></label><select class="field mini">${(hayYa ? CUENTAS_PRUEBA : [[TEST_TOKEN, TEST_TOKEN], ...CUENTAS_PRUEBA]).map(([t, n]) =>
      `<option value="${esc(t)}"${t === TEST_TOKEN ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    el.querySelector('select').addEventListener('change', e => {
      try { localStorage.setItem('pscr.prueba', e.target.value); } catch (err) { /* nada */ }
      location.href = location.pathname + location.hash;
    });
    document.body.appendChild(el);
  }

  // ---------------- arrancar ----------------
  let refrescoN = 0;
  async function alCambiarRuta() {
    const r = ruta();
    if (r.v === 'perfil') { if (!S.perfil || S.perfil.codigo !== r.codigo || S.perfil.err) { cargarPerfil(r.codigo).then(repintarSuave); } }
    if (r.v === 'programa' && r.sec === 'herr' && vistaPrograma() === 'panel') {
      if (!S.ov || S.ov.k !== S.yo.comunidad.overlay) cargarOv().then(repintarSuave);
      if (!S.meta) cargarMeta().then(() => pintarEn('meta', meta()));
    }
  }
  async function arrancar() {
    document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = T(el.dataset.t); });
    if (hay('pag.titulo')) document.title = T('pag.titulo').replace(/<[^>]*>/g, '');
    // (Enlaces del juego con ?c=CÓDIGO o ?v=comunidades: al # de siempre.)
    const qc = QS.get('c'), qv = QS.get('v');
    if (qc && /^[A-Za-z0-9]{3,12}$/.test(qc) && !location.hash) history.replaceState(null, '', location.pathname + '#/c/' + qc.toUpperCase());
    else if (qv === 'comunidades' && !location.hash) history.replaceState(null, '', location.pathname + '#/comunidades');
    twitchVuelta();
    const viejas = leer('pscr.reglas');
    if (viejas && viejas.tiers) S.reglas = viejas;
    pintar();
    const pub = cargarPublico().then(() => { repintarSuave(); alCambiarRuta(); });
    if (LOCAL) {
      selectorPrueba();
      S.sesion = TEST_TOKEN ? 'dentro' : 'fuera';
      await Promise.all([pub, cargarMio()]);
      repintar(); alCambiarRuta();
    } else {
      fbInit().then(() => {
        S.fb.auth().onAuthStateChanged(async user => {
          S.user = user || null;
          S.sesion = !user ? 'fuera' : user.isAnonymous ? 'anon' : 'dentro';
          S.yo = null; S.mias = null; S.errYo = null; S.errMias = null; S.estilo = null;
          if (S.sesion === 'dentro') await cargarMio();
          if (S.sesion === 'dentro' && ruta().v === 'entrar') ir('#/'); else repintar();
          alCambiarRuta();
        });
      }).catch(e => { console.error('firebase', e); S.sesion = 'fuera'; repintar(); });
    }
    window.addEventListener('hashchange', () => {
      S.conf = null; S.avisoInicio = '';
      pintar();
      const f = S.despues; S.despues = null;
      if (f) f(); else scrollTo(0, 0);
      alCambiarRuta();
    });
    // Cada segundo, las cuentas atrás; cada 10 s, el torneo en marcha (en «Tu comunidad»); cada minuto, lo demás.
    setInterval(() => {
      let fin = false;
      for (const el of document.querySelectorAll('[data-hasta]')) {
        const q = Math.max(0, Math.ceil((+el.dataset.hasta - ahora()) / 1000));
        el.textContent = mmss(q);
        if (!q && el.dataset.fin && !el.dataset.hecho) { el.dataset.hecho = '1'; fin = true; }
      }
      if (fin) repintarSuave();
      if (document.hidden) return;
      refrescoN++;
      const r = ruta(), t = S.yo && S.yo.torneo;
      if (refrescoN % 10 === 0 && r.v === 'programa' && r.sec === 'comu' && t && (t.estado === 'abierto' || t.estado === 'marcha')) cargarMio().then(repintarSuave);
      if (refrescoN % 60 === 0) {
        Promise.all([cargarPublico(), cargarMio(), r.v === 'perfil' && r.codigo ? cargarPerfil(r.codigo) : null, r.v === 'programa' && r.sec === 'herr' ? cargarOv() : null]).then(repintarSuave);
      }
    }, 1000);
  }
  arrancar();
})();

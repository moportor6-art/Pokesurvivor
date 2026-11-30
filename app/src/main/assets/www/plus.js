/*
 * PokéSurvivor Offline — Plus (local).
 * Ideas de PokeSurvivor Plus (extensión MIT de PokeSurvivorPlus) rehechas para esta versión del juego y para el teléfono.
 * No toca el código del juego: se engancha a sus módulos por su forma (no por su nombre, que cambia entre versiones)
 * y cada mejora se apaga sola si el juego cambia y deja de encajar (el juego sigue como siempre).
 *
 *  · ∞ Sin fin: sin Juicio a los 30:00; las hordas siguen, cada vez más fuertes, con jefes cada 4 min.
 *    «Invocar a Arceus» en la pausa termina la partida con el Juicio.
 *  · Medidor de daño por movimiento (total, % y DPS) durante la partida.
 *  · Minimapa: enemigos, jefes y shinies alrededor.
 *  · Brillo rojo en los bordes con poca vida.
 *  · Campo de visión más amplio (ver más mapa).
 *  · Historial de partidas, récords por Pokémon y detalle de cada partida con gráfica de daño.
 *  Todo se configura en el panel «Plus» (toca las estadísticas del menú o el botón Plus en la pausa).
 */
(function () {
  'use strict';
  var LS = 'psplus.';
  function load(k, d) { try { var v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* lleno */ } }
  var cfg = Object.assign({ power: true, evo: true, berries: true, autoOrbs: true, sprint: true, meter: true, minimap: true, glow: false, fov: 1.15, endlessDefault: false, breakProps: true }, load('cfg', {}));
  function saveCfg() { save('cfg', cfg); }
  var failed = {};
  function safe(name, fn) {
    return function () {
      if (failed[name]) return;
      try { return fn.apply(this, arguments); } catch (e) { failed[name] = String(e); console.warn('[plus] apagado: ' + name, e); }
    };
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; e.setAttribute('translate', 'no'); return e; }
  function fmtT(s) { s = Math.max(0, Math.floor(s || 0)); var m = Math.floor(s / 60); return m + ':' + ('0' + (s % 60)).slice(-2); }
  function fmtN(n) { n = Math.round(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : String(n); }
  function visible(id) { var e = document.getElementById(id); return !!e && !e.classList.contains('hidden') && getComputedStyle(e).display !== 'none'; }

  // ─── Módulos del juego, reconocidos por su forma ───
  var M = {};
  function find(keys) {
    var B = window.PSLocal && window.PSLocal.game();
    if (!B) return null;
    for (var k in B) {
      var o = B[k];
      if (!o || typeof o !== 'object') continue;
      var ok = true;
      for (var i = 0; i < keys.length; i++) if (!(keys[i] in o)) { ok = false; break; }
      if (ok) return o;
    }
    return null;
  }
  function modules() {
    if (M.ready) return true;
    var B = window.PSLocal && window.PSLocal.game();
    if (!B) return false;
    M.G = find(['startRun', 'togglePause', 'player', 'clock', 'state']);
    M.J = B.Judgment;
    M.E = find(['queryCircle', 'bossAlive', 'shinies', 'all']);
    M.S = find(['banner', 'burst', 'debugBoss', 'CAP', 'update']);
    M.C = find(['VIEW_W', 'zoomTo', 'baseScale']);
    M.R = find(['inArena', 'rift', 'timeLeft']);
    M.X = find(['abort', 'takeOver', 'blocksRifts', 'fighting']);   // el evento de antes del Juicio (Eternatus)
    M.ready = !!(M.G && M.J && M.E);
    return M.ready;
  }

  // ─── ∞ Sin fin ───
  var endless = { armed: false, on: false, nextBoss: 0, hooked: false };
  var hookEndless = safe('Sin fin', function () {
    if (endless.hooked || !M.J || !M.S || !M.E) return;
    endless.hooked = true;
    var J = M.J, S = M.S, E = M.E, G = M.G;
    var jUp = J.update;
    J.update = function (dt, players, t) {   // sin Juicio mientras dure la partida sin fin
      if (endless.on && !J.active && !J.fighting && !J.cinematic) {
        // como el original a los 30:00: si la pelea previa sigue, se corta (si no, frenaría las hordas para siempre)
        var X = M.X;
        if (t >= J.AT && X && X.active && (X.fighting || X.cinematic) && !endless.cut) { endless.cut = true; X.abort(); }
        t = Math.min(t, J.AT - 1);
      }
      return jUp.call(this, dt, players, t);
    };
    var sUp = S.update;
    S.update = function (dt, players, t) {   // después de 29:00 las hordas repiten el tramo 25:00–29:00
      if (endless.on && t >= J.AT - 60) t = (J.AT - 300) + ((t - (J.AT - 300)) % 240);
      return sUp.call(this, dt, players, t);
    };
    var add = E.add;
    E.add = function (e) {   // y cada minuto pasado 30:00 son un 10 % más duras
      if (endless.on && e && G.time > J.AT && typeof e.hp === 'number') {
        var k = 1 + (G.time - J.AT) / 600;
        e.hp *= k; e.maxHp *= k;
        if (typeof e.dmg === 'number') e.dmg *= 1 + (k - 1) / 2;
      }
      return add.apply(this, arguments);
    };
  });
  var tickEndless = safe('Sin fin (jefes)', function () {
    if (!endless.on || !M.S || M.G.state !== 'playing') return;
    var t = M.G.time;
    if (t > M.J.AT && t >= endless.nextBoss) {
      endless.nextBoss = t + 240;
      if (!M.E.bossAlive()) M.S.debugBoss();
    }
  });
  function summonArceus() {
    endless.on = false;
    var r = $('#btn-resume'); if (r) r.click();
    toast('¡Arceus fue invocado!', '#ffd23f');
  }

  // ─── Medidor de daño ───
  var meterBox = null, dmgHist = [];
  var drawMeter = safe('Medidor de daño', function (pl, inRun) {
    if (!cfg.meter || !inRun) { if (meterBox) meterBox.style.display = 'none'; return; }
    if (!meterBox) {
      meterBox = el('div', 'psp-meter');
      meterBox.addEventListener('click', function () { meterBox.classList.toggle('min'); });
      document.body.appendChild(meterBox);
    }
    meterBox.style.display = '';
    var total = pl.dmgDealt || 0, now = M.G.time;
    dmgHist.push([now, total]);
    while (dmgHist.length > 2 && now - dmgHist[0][0] > 10) dmgHist.shift();
    var dps = dmgHist.length > 1 ? (total - dmgHist[0][1]) / Math.max(1, now - dmgHist[0][0]) : 0;
    var moves = (pl.moves || []).slice().sort(function (a, b) { return (b.dealt || 0) - (a.dealt || 0); });
    var html = '<div class="h">Daño ' + fmtN(total) + ' · ' + fmtN(dps) + '/s' + (endless.on ? ' · ∞' : '') + '</div>';
    if (!meterBox.classList.contains('min')) {
      for (var i = 0; i < moves.length; i++) {
        var m = moves[i], p = total > 0 ? (m.dealt || 0) / total : 0;
        html += '<div class="r"><span class="t t-' + m.type + '"></span><span class="n">' + (m.name || m.id) + '</span><span class="v">'
          + fmtN(m.dealt) + ' · ' + Math.round(p * 100) + '%</span><i style="width:' + Math.round(p * 100) + '%"></i></div>';
      }
    }
    if (meterBox.innerHTML !== html) meterBox.innerHTML = html;
  });

  // ─── Minimapa ───
  var mm = null;
  var drawMinimap = safe('Minimapa', function (pl, inRun) {
    if (!cfg.minimap || !inRun) { if (mm) mm.style.display = 'none'; return; }
    if (!mm) {
      mm = document.createElement('canvas');
      mm.className = 'psp-mm';
      mm.width = mm.height = 220;
      document.body.appendChild(mm);
    }
    mm.style.display = '';
    var c = mm.getContext('2d'), W = 220, R = 1400, k = (W / 2 - 6) / R;
    c.clearRect(0, 0, W, W);
    c.fillStyle = 'rgba(10,16,40,.55)';
    c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 2, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.stroke();
    var en = M.E.all() || [];
    for (var i = 0; i < en.length; i++) {
      var e = en[i];
      if (e.dead) continue;
      var dx = (e.x - pl.x) * k, dy = (e.y - pl.y) * k, d = Math.hypot(dx, dy), lim = W / 2 - 8;
      if (d > lim) { if (!e.boss && !e.shiny) continue; dx *= lim / d; dy *= lim / d; }
      c.fillStyle = e.boss ? '#ff4d5e' : e.shiny ? '#ffe14d' : 'rgba(230,236,255,.75)';
      var r = e.boss ? 7 : e.shiny ? 5 : 3;
      c.beginPath(); c.arc(W / 2 + dx, W / 2 + dy, r, 0, 6.2832); c.fill();
    }
    var rift = M.R && M.R.rift;
    if (rift && typeof rift.x === 'number') {
      var rx = (rift.x - pl.x) * k, ry = (rift.y - pl.y) * k, rd = Math.hypot(rx, ry), rl = W / 2 - 10;
      if (rd > rl) { rx *= rl / rd; ry *= rl / rd; }
      c.strokeStyle = '#b77dff'; c.lineWidth = 4; c.beginPath(); c.arc(W / 2 + rx, W / 2 + ry, 8, 0, 6.2832); c.stroke();
    }
    c.fillStyle = '#4dd2ff'; c.beginPath(); c.arc(W / 2, W / 2, 6, 0, 6.2832); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
  });

  // ─── Poca vida ───
  var glow = null;
  var drawGlow = safe('Brillo de poca vida', function (pl, inRun) {
    if (!glow) { glow = el('div', 'psp-glow'); document.body.appendChild(glow); }
    var low = cfg.glow && inRun && pl.maxHp > 0 && pl.hp / pl.maxHp < 0.2 && !pl.dead;
    glow.style.opacity = low ? String(0.55 + 0.35 * Math.sin(Date.now() / 180)) : '0';
  });

  // ─── Campo de visión ───
  var fovHooked = false, fovNow = 1;
  var applyFov = safe('Campo de visión', function () {
    if (!M.C || typeof M.C.baseScale !== 'function') return;
    if (!fovHooked) {   // la cámara calcula su escala con baseScale(): dividirla por el campo de visión aleja la vista
      fovHooked = true;
      var bs = M.C.baseScale;
      M.C.baseScale = function () { return bs.apply(this, arguments) / (cfg.fov || 1); };
    }
    if (fovNow !== cfg.fov) { fovNow = cfg.fov; window.dispatchEvent(new Event('resize')); }
  });

  // ─── Historial y récords ───
  var run = null;
  function startRun() {
    var pl = M.G.player;
    endless.on = endless.armed;
    endless.armed = false;
    endless.nextBoss = 0;
    endless.cut = false;
    spare = {}; healStock = 0; if (window.PSPlus) window.PSPlus.spare = spare;
    try { var sv0 = saveObj(); achAtStart = sv0 && sv0.ach ? Object.keys(sv0.ach) : []; } catch (e) { achAtStart = null; }
    dmgHist = [];
    runId = Date.now();
    var resumed = !!pendingPlus;
    if (pendingPlus) {   // partida continuada: sin fin, bayas de repuesto y bayas guardadas como estaban
      endless.on = !!pendingPlus.endless; endless.nextBoss = pendingPlus.nextBoss || 0;
      spare = pendingPlus.spare || {}; healStock = pendingPlus.healStock || 0;
      if (window.PSPlus) window.PSPlus.spare = spare;
      pendingPlus = null;
    }
    run = { at: Date.now(), dex: pl.dex, shiny: !!pl.shiny, name: (pl.mon && (pl.mon.name || pl.mon.n)) || '', endless: endless.on, series: [], lastS: 0, resumed: resumed };
  }
  var sampleRun = safe('Historial', function (pl) {
    if (!run) return;
    var t = M.G.time;
    if (t - run.lastS >= 10) { run.lastS = t; run.series.push(Math.round(pl.dmgDealt || 0)); }
    run.last = { time: t, level: pl.level, kills: pl.kills, bosses: pl.bosses, dmg: pl.dmgDealt, dex: pl.dex, shiny: pl.shiny,
      moves: (pl.moves || []).map(function (m) { return { n: m.name || m.id, t: m.type, d: Math.round(m.dealt || 0) }; }),
      won: !!(M.J.active || M.J.fighting) };
  });
  var endRun = safe('Historial (fin)', function () {
    if (!run || !run.last) { run = null; return; }
    var L = run.last, rec = {
      at: run.at, dex: L.dex, shiny: !!L.shiny, name: run.name, endless: run.endless, time: Math.round(L.time), level: L.level,
      kills: L.kills, bosses: L.bosses, dmg: Math.round(L.dmg || 0), dps: Math.round((L.dmg || 0) / Math.max(1, L.time)), moves: L.moves, series: run.series
    };
    var runs = load('runs', []);
    runs.unshift(rec);
    save('runs', runs.slice(0, 60));
    var recs = load('records', {}), r = recs[rec.dex] || { runs: 0 }, news = [];
    r.runs++;
    [['time', 'tiempo'], ['level', 'nivel'], ['kills', 'derrotados'], ['dmg', 'daño'], ['dps', 'daño por segundo']].forEach(function (f) {
      if (r.runs > 1 && (rec[f[0]] || 0) > (r[f[0]] || 0)) news.push(f[1]);
      r[f[0]] = Math.max(r[f[0]] || 0, rec[f[0]] || 0);
    });
    r.name = rec.name || r.name;
    recs[rec.dex] = r;
    save('records', recs);
    if (news.length) toast('¡Nuevo récord con ' + (rec.name || 'tu Pokémon') + ': ' + news.join(', ') + '!', '#5fe08a');
    run = null;
    endless.on = false;
  });

  // ─── Avisos ───
  function toast(text, color) {
    var t = el('div', 'psp-toast', text);
    t.style.borderColor = color || '#ffd23f';
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 2600);
    setTimeout(function () { t.remove(); }, 3200);
  }

  // ─── Panel Plus: partidas, récords y opciones ───
  var panel = null, tab = 'runs';
  function openPanel(which) {
    tab = which || tab;
    if (!panel) {
      panel = el('div', 'psp-panel');
      panel.addEventListener('click', function (e) {
        var b = e.target.closest('[data-a]');
        if (!b) { if (e.target === panel) closePanel(); return; }
        var a = b.dataset.a;
        if (a === 'close') closePanel();
        else if (a === 'tab') { tab = b.dataset.t; render(); }
        else if (a === 'run') { tab = 'run:' + b.dataset.i; render(); }
        else if (a === 'opt') { cfg[b.dataset.k] = !cfg[b.dataset.k]; saveCfg(); render(); }
        else if (a === 'fov') { cfg.fov = +b.dataset.v; saveCfg(); applyFov(); render(); }
        else if (a === 'clear') { if (b.dataset.sure) { save('runs', []); save('records', {}); render(); } else { b.dataset.sure = 1; b.textContent = '¿Seguro? Toca otra vez'; } }
      });
      document.body.appendChild(panel);
    }
    panel.style.display = '';
    render();
  }
  function closePanel() { if (panel) panel.style.display = 'none'; }
  window.psPlusClose = function () { if (panel && panel.style.display !== 'none') { closePanel(); return true; } return false; };

  function render() {
    var runs = load('runs', []), recs = load('records', {});
    var tabs = [['runs', 'Partidas'], ['recs', 'Récords'], ['opts', 'Opciones']];
    var h = '<div class="box psp-box"><div class="psp-top"><b>Plus</b><div class="psp-tabs">'
      + tabs.map(function (t) { return '<button class="btn small ' + (tab === t[0] || (t[0] === 'runs' && tab.indexOf('run:') === 0) ? 'gold' : 'ghost') + '" data-a="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('')
      + '</div><button class="btn small ghost" data-a="close">Volver</button></div><div class="psp-body">';
    if (tab === 'runs') {
      var tot = runs.reduce(function (a, r) { a.t += r.time; a.k += r.kills || 0; a.d += r.dmg || 0; return a; }, { t: 0, k: 0, d: 0 });
      h += '<div class="psp-sum">' + runs.length + ' partidas · ' + fmtT(tot.t) + ' jugado · ' + fmtN(tot.k) + ' derrotados · ' + fmtN(tot.d) + ' de daño</div>';
      if (!runs.length) h += '<p class="psp-empty">Todavía no hay partidas. ¡Juega una!</p>';
      runs.forEach(function (r, i) {
        h += '<button class="psp-run" data-a="run" data-i="' + i + '"><span class="n">' + (r.endless ? '∞ ' : '') + (r.name || ('#' + r.dex)) + (r.shiny ? ' ✦' : '')
          + '</span><span>' + fmtT(r.time) + '</span><span>Nv. ' + r.level + '</span><span>' + fmtN(r.kills) + ' derr.</span><span>' + fmtN(r.dps) + '/s</span><span class="d">'
          + new Date(r.at).toLocaleDateString() + '</span></button>';
      });
    } else if (tab.indexOf('run:') === 0) {
      var r = runs[+tab.slice(4)];
      if (r) {
        h += '<div class="psp-sum">' + (r.endless ? '∞ Sin fin · ' : '') + (r.name || '#' + r.dex) + (r.shiny ? ' ✦' : '') + ' · ' + fmtT(r.time) + ' · Nv. ' + r.level
          + ' · ' + fmtN(r.kills) + ' derrotados · ' + (r.bosses || 0) + ' jefes · ' + fmtN(r.dmg) + ' de daño · ' + fmtN(r.dps) + '/s</div>';
        h += '<canvas class="psp-graph" width="1000" height="260"></canvas><div class="psp-moves">';
        var tot2 = r.dmg || 1;
        (r.moves || []).slice().sort(function (a, b) { return b.d - a.d; }).forEach(function (m) {
          var p = Math.round(m.d / tot2 * 100);
          h += '<div class="r"><span class="t t-' + m.t + '"></span><span class="n">' + m.n + '</span><span class="v">' + fmtN(m.d) + ' · ' + p + '%</span><i style="width:' + p + '%"></i></div>';
        });
        h += '</div><button class="btn small ghost" data-a="tab" data-t="runs">← Partidas</button>';
      }
    } else if (tab === 'recs') {
      var ids = Object.keys(recs).sort(function (a, b) { return (recs[b].time || 0) - (recs[a].time || 0); });
      if (!ids.length) h += '<p class="psp-empty">Los récords de cada Pokémon aparecen aquí al terminar partidas.</p>';
      else h += '<div class="psp-rec h"><span class="n">Pokémon</span><span>Partidas</span><span>Tiempo</span><span>Nivel</span><span>Derrot.</span><span>Daño</span><span>DPS</span></div>';
      ids.forEach(function (id) {
        var x = recs[id];
        h += '<div class="psp-rec"><span class="n">' + (x.name || '#' + id) + '</span><span>' + x.runs + '</span><span>' + fmtT(x.time) + '</span><span>' + (x.level || 0)
          + '</span><span>' + fmtN(x.kills) + '</span><span>' + fmtN(x.dmg) + '</span><span>' + fmtN(x.dps) + '</span></div>';
      });
    } else if (tab === 'opts') {
      var opt = function (k, t, d) { return '<button class="psp-opt" data-a="opt" data-k="' + k + '"><span class="sw' + (cfg[k] ? ' on' : '') + '"></span><span><b>' + t + '</b><small>' + d + '</small></span></button>'; };
      h += opt('evo', 'Próxima evolución', 'Junto a tu vida: a qué evoluciona y en qué nivel (▲ si no evoluciona: nivel en que se hace más fuerte).');
      h += opt('power', 'Potencia en las cartas', 'Al aprender o mejorar un ataque: daño, golpes, recarga y daño por segundo (antes → después).');
      h += opt('sprint', 'Botón de correr', 'Acelerón de +60 % de velocidad 3 s cada 20 s (también con Mayús).');
      h += opt('autoOrbs', 'Esferas automáticas', 'Las esferas se usan solas: rodeado o con poca vida (Sopor, Ráfaga, Ralento), jefe cerca (Foco) o pantalla llena (Lumino).');
      h += opt('berries', 'Bayas de repuesto', 'Las bayas de vida que coges con la vida llena se guardan (hasta 5) y curan solas bajo el 35 %; una baya igual a la que llevas se guarda de repuesto (hasta 3).');
      h += opt('meter', 'Medidor de daño', 'Daño de cada movimiento y daño por segundo. Tócalo en partida para encogerlo.');
      h += opt('minimap', 'Minimapa', 'Enemigos (blanco), jefes (rojo), shinies (amarillo) y grietas (morado).');
      h += opt('glow', 'Brillo de poca vida', 'Bordes rojos y latido con menos del 20 % de vida (además del oscurecido del juego).');
      h += opt('breakProps', 'Golpear objetos', 'Tu Pokémon golpea solo las rocas, calabazas y demás objetos rompibles que tiene al lado, aunque haya enemigos.');
      h += opt('endlessDefault', '∞ Sin fin por defecto', 'Jugar siempre sin fin (sin Juicio a los 30:00). También se puede elegir en cada partida.');
      h += '<div class="psp-fov"><b>Campo de visión</b><small>Ver más mapa alrededor (1× es como el original).</small><div>'
        + [1, 1.15, 1.25, 1.4].map(function (v) { return '<button class="btn small ' + (Math.abs(cfg.fov - v) < 0.01 ? 'gold' : 'ghost') + '" data-a="fov" data-v="' + v + '">' + v + '×</button>'; }).join('') + '</div></div>';
      var off = Object.keys(failed);
      h += '<p class="psp-empty">' + (off.length ? 'Apagado porque el juego cambió: ' + off.join(', ') : 'Todo funcionando con esta versión del juego.') + '</p>';
      h += '<button class="btn small ghost" data-a="clear">Borrar historial y récords</button>';
    }
    h += '</div></div>';
    panel.innerHTML = h;
    var g = panel.querySelector('.psp-graph');
    if (g) graph(g, runs[+tab.slice(4)]);
  }
  function graph(cv, r) {
    var c = cv.getContext('2d'), W = cv.width, H = cv.height, s = (r && r.series) || [];
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(0, 0, W, H);
    if (s.length < 2) { c.fillStyle = '#cfd8ff'; c.font = '28px sans-serif'; c.fillText('Partida muy corta para la gráfica', 30, H / 2); return; }
    var dps = [];
    for (var i = 1; i < s.length; i++) dps.push(Math.max(0, (s[i] - s[i - 1]) / 10));
    var max = Math.max.apply(null, dps) || 1;
    c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 1;
    for (var y = 1; y < 4; y++) { c.beginPath(); c.moveTo(0, H * y / 4); c.lineTo(W, H * y / 4); c.stroke(); }
    c.beginPath();
    dps.forEach(function (v, i) { var x = i / (dps.length - 1) * (W - 20) + 10, yy = H - 20 - v / max * (H - 50); i ? c.lineTo(x, yy) : c.moveTo(x, yy); });
    c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#cfd8ff'; c.font = '26px sans-serif';
    c.fillText('Daño por segundo · máx. ' + fmtN(max) + '/s', 14, 32);
  }

  // ─── Botones en el juego ───
  var hookUi = safe('Botones', function () {
    // «∞ Sin fin» dentro de Jugar
    var play = $('.menu-list [data-go="play"]');
    if (play && !play.querySelector('.psp-endless')) {
      var b = el('span', 'psp-endless', '∞ Sin fin');
      b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); endless.armed = true; play.click(); }, true);
      play.appendChild(b);
      play.addEventListener('click', function () { if (cfg.endlessDefault) endless.armed = true; });
    }
    // Las estadísticas del menú abren el panel
    var stats = $('.menu-list > :not([data-go]):last-child');
    if (stats && !stats.dataset.psp) {
      stats.dataset.psp = 1;
      stats.classList.add('psp-statsbtn');
      stats.addEventListener('click', function () { openPanel('runs'); });
      stats.appendChild(el('span', 'psp-plus-tag', 'Plus ›'));
    }
    // Pausa: Invocar a Arceus (sin fin) y Plus
    var pause = $('#scr-pause .pause-box') || $('#scr-pause .box');
    if (pause && !pause.querySelector('.psp-pause')) {
      var row = el('div', 'psp-pause');
      var arc = el('button', 'btn gold psp-arceus', 'Invocar a Arceus');
      arc.addEventListener('click', summonArceus);
      var pl = el('button', 'btn ghost', 'Plus: opciones');
      pl.addEventListener('click', function () { openPanel('opts'); });
      row.appendChild(arc); row.appendChild(pl);
      var resume = $('#btn-resume');
      (resume && resume.parentNode === pause ? pause : (resume ? resume.parentNode : pause)).appendChild(row);
    }
    var arcBtn = $('.psp-arceus');
    if (arcBtn) arcBtn.style.display = endless.on ? '' : 'none';
    var badge = $('.psp-inf');
    if (endless.on && !badge) { badge = el('div', 'psp-inf', '∞ Sin fin'); document.body.appendChild(badge); }
    if (badge) badge.style.display = endless.on && M.G.state === 'playing' ? '' : 'none';
  });

  var CSS = [
    '.psp-meter{position:fixed;left:max(8px,env(safe-area-inset-left));top:22%;z-index:40;min-width:170px;max-width:240px;padding:6px 8px;border-radius:10px;background:rgba(10,16,40,.62);color:#eef2ff;font-size:11px;line-height:1.25;pointer-events:auto}',
    '.psp-meter .h{font-weight:bold;color:#ffd23f;margin-bottom:3px;white-space:nowrap}.psp-meter.min .r{display:none}',
    '.psp-meter .r,.psp-moves .r{position:relative;display:flex;gap:6px;align-items:center;padding:2px 0;white-space:nowrap}.psp-meter .r i,.psp-moves .r i{position:absolute;left:0;bottom:0;height:2px;background:#ffd23f;opacity:.7}',
    '.psp-meter .n,.psp-moves .n{flex:1;overflow:hidden;text-overflow:ellipsis}.psp-meter .v,.psp-moves .v{opacity:.85}',
    '.t{width:8px;height:8px;border-radius:50%;background:#aaa;flex:none}.t-fire{background:#ff7b3a}.t-water{background:#4d9dff}.t-grass{background:#5fd35f}.t-electric{background:#ffd23f}.t-ice{background:#8ff0ff}.t-fighting{background:#d04a3a}.t-poison{background:#b55fd3}.t-ground{background:#d9b25f}.t-flying{background:#9fb8ff}.t-psychic{background:#ff6fae}.t-bug{background:#a8c23a}.t-rock{background:#b8a45f}.t-ghost{background:#7a63b5}.t-dragon{background:#6f5fff}.t-dark{background:#6b5a4d}.t-steel{background:#a9b8c8}.t-fairy{background:#ffa8e0}.t-normal{background:#c8c2a8}',
    '.psp-mm{position:fixed;right:max(10px,env(safe-area-inset-right));top:64px;width:104px;height:104px;z-index:40;pointer-events:none;opacity:.9}',
    '.psp-glow{position:fixed;inset:0;z-index:39;pointer-events:none;opacity:0;box-shadow:inset 0 0 90px 30px rgba(255,30,50,.75);transition:opacity .15s}',
    '.psp-inf{position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:40;color:#c9a8ff;font-size:12px;font-weight:bold;text-shadow:0 1px 2px #000;pointer-events:none}',
    '.psp-toast{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:60;padding:8px 14px;border-radius:10px;border:2px solid;background:rgba(14,22,56,.92);color:#fff;font-size:14px;transition:opacity .5s;pointer-events:none;text-align:center;max-width:80vw}.psp-toast.out{opacity:0}',
    '.psp-resume{position:absolute;left:8px;top:8px;z-index:2;padding:5px 11px;border-radius:999px;background:#2fae5a;color:#fff;font-size:12px;font-weight:bold;box-shadow:0 2px 0 #1b6e37;cursor:pointer;white-space:nowrap;animation:psp-pulse 1.6s ease-in-out infinite}',
    '@keyframes psp-pulse{50%{filter:brightness(1.25)}}.psp-savequit{background:#2fae5a!important;color:#fff!important}',
    '.menu-list [data-go="play"]{position:relative}.psp-endless{position:absolute;right:8px;bottom:8px;padding:4px 10px;border-radius:999px;background:#7b4ae0;color:#fff;font-size:12px;font-weight:bold;box-shadow:0 2px 0 #4a2a9a;cursor:pointer}',
    '.psp-statsbtn{position:relative;cursor:pointer}.psp-plus-tag{position:absolute;right:6px;top:3px;padding:1px 6px;border-radius:6px;background:#7b4ae0;color:#fff;font-size:9px;font-weight:bold}',
    '.psp-pause{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}',
    '.psp-panel{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}',
    '.psp-box{width:min(94vw,860px);height:min(92vh,560px);display:flex;flex-direction:column;padding:10px 12px!important;color:#eef2ff}',
    '.psp-top{display:flex;gap:10px;align-items:center}.psp-top>b{font-size:20px;color:#ffd23f}.psp-tabs{flex:1;display:flex;gap:6px}',
    '.psp-body{flex:1;overflow:auto;margin-top:8px;-webkit-overflow-scrolling:touch}.psp-sum{margin:2px 0 8px;opacity:.9;font-size:13px}.psp-empty{opacity:.75;font-size:13px}',
    '.psp-run,.psp-rec{display:grid;grid-template-columns:2fr repeat(4,1fr) 1.2fr;gap:6px;width:100%;padding:7px 8px;margin:0 0 4px;border-radius:8px;border:0;background:rgba(255,255,255,.07);color:inherit;font:inherit;font-size:12px;text-align:left}',
    '.psp-rec{grid-template-columns:2fr repeat(6,1fr)}.psp-rec.h{background:none;opacity:.7}.psp-run .n,.psp-rec .n{font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.psp-run .d{opacity:.6}',
    '.psp-graph{width:100%;height:auto;border-radius:8px;margin-bottom:8px}.psp-moves{font-size:13px;margin-bottom:8px}',
    '.psp-opt{display:flex;gap:10px;align-items:center;width:100%;padding:8px;margin:0 0 6px;border-radius:8px;border:0;background:rgba(255,255,255,.07);color:inherit;font:inherit;text-align:left}',
    '.psp-opt small,.psp-fov small{display:block;opacity:.75;font-size:11px;margin-top:2px}',
    '.psp-opt .sw{flex:none;width:38px;height:22px;border-radius:11px;background:#3a4470;position:relative}.psp-opt .sw:after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#cfd8ff;transition:left .15s}',
    '.psp-opt .sw.on{background:#5fd35f}.psp-opt .sw.on:after{left:19px;background:#fff}.psp-fov{padding:8px;margin-bottom:8px}.psp-fov div{display:flex;gap:6px;margin-top:6px}',
    '.psp-evo{position:fixed;left:calc(max(8px,env(safe-area-inset-left)) + 238px);top:14px;z-index:40;display:flex;align-items:center;gap:4px;padding:2px 8px 6px 6px;border-radius:10px;background:rgba(10,16,40,.55);color:#ffd23f;font-size:12px;pointer-events:none;position:fixed}',
    '.psp-evo .ar{color:#cfd8ff;font-size:12px}.psp-evo img{width:30px;height:30px;image-rendering:pixelated;border-radius:6px;background:rgba(255,255,255,.08)}',
    '.psp-evo .q{width:30px;height:30px;display:grid;place-items:center;border-radius:6px;background:rgba(255,255,255,.1);color:#fff;font-weight:bold;font-size:16px}.psp-evo .q.up{color:#5fe08a;font-size:13px}',
    '.psp-evo i{position:absolute;left:8px;right:8px;bottom:2px;height:3px;border-radius:2px;background:rgba(255,255,255,.15)}.psp-evo i u{display:block;height:100%;width:0;border-radius:2px;background:#ffd23f;text-decoration:none}.psp-evo.grow i u{background:#5fe08a}',
    '.psp-spare{position:fixed;left:calc(max(8px,env(safe-area-inset-left)) + 6px);top:58px;z-index:40;display:flex;gap:8px;padding:2px 8px;border-radius:8px;background:rgba(10,16,40,.55);font-size:11px;font-weight:bold;pointer-events:none}',
    '.psp-sprint{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:84px;z-index:41;width:64px;height:64px;border-radius:50%;border:3px solid #ffb24d;color:#fff;font:inherit;font-size:11px;padding:0;touch-action:none;',
    'background:conic-gradient(rgba(255,178,77,.55) calc(var(--f,100)*1%),rgba(10,16,40,.7) 0);opacity:.7}',
    '.psp-sprint.ready{opacity:1;box-shadow:0 0 12px rgba(255,178,77,.7)}.psp-sprint.active{background:#ffb24d;color:#1a1030}.psp-sprint b{pointer-events:none}',
    '.psp-badge{position:absolute;right:6px;top:6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#ff3b4e;color:#fff;font-size:11px;line-height:18px;font-weight:bold;text-align:center;box-shadow:0 0 0 2px #1c2a66}',
    '.psp-badge.in{position:relative;right:auto;top:-1px;margin-left:6px;display:inline-block}.menu-list [data-go="goals"],#goals-tabs .tab{position:relative}',
    '.psp-claim{display:block;margin:-4px 0 4px auto}.psp-over{margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(95,224,138,.12);border:1px solid rgba(95,224,138,.45);text-align:center}',
    '.psp-over .l{font-size:13px;margin-bottom:6px}',
    '.psp-pw{margin-top:3px;font-size:11px;line-height:1.3;color:#ffd9a0}.psp-pw b{color:#ffe14d}.psp-pw i{opacity:.75;font-style:normal}',
    '.psp-gall{background:#7b4ae0!important;color:#fff!important}.psp-uall{margin-left:8px}',
    '#scr-dex #dex-detail .dex-stage{transform:scale(.7)!important;transform-origin:top center!important;margin:0 auto -34px!important}#scr-dex #dex-detail h3,#scr-dex #dex-detail .dex-name{font-size:15px!important;margin:2px 0!important}',
    '#scr-dex #dex-detail{font-size:12px}#scr-dex #dex-detail .btn{padding-top:6px!important;padding-bottom:6px!important;font-size:13px}#scr-dex #dex-detail .stat,#scr-dex #dex-detail .bar{margin-top:2px!important}',
    // Pokédex para teléfono
    '#scr-dex .box.wide{overflow:hidden!important;display:flex!important;flex-direction:column;padding-top:8px!important;padding-bottom:8px!important;gap:5px}',
    '#scr-dex .box.wide>.row{flex:none;margin:0!important}#scr-dex .box.wide>.row h2{font-size:17px;margin:0;white-space:nowrap}#scr-dex .box.wide>.row .btn{padding-top:3px;padding-bottom:3px}',
    '#scr-dex #dex-gens{flex:none;flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden!important;gap:5px;margin:0!important;padding:1px 0 3px;scrollbar-width:none}',
    '#scr-dex #dex-gens .gen-tab{flex:none;flex-direction:row!important;align-items:baseline;gap:5px;padding:4px 9px!important;min-height:0!important}#scr-dex #dex-gens .gen-tab b{font-size:13px}#scr-dex #dex-gens .gen-tab small{font-size:10px;opacity:.8}',
    '#scr-dex .split{flex:1;min-height:0;margin:0!important;grid-template-columns:minmax(0,1fr) 236px!important;gap:8px}',
    '#scr-dex .split>div:first-child{position:relative;min-height:0;display:flex!important;flex-direction:column;gap:5px}',
    '#scr-dex .dex-tools{flex:none;flex-wrap:nowrap!important;gap:5px;align-items:center}#scr-dex #dex-q{flex:1 1 120px;min-width:90px;height:30px}#scr-dex #dex-type{flex:0 1 120px;min-width:84px;height:30px}',
    '#scr-dex #dex-count{white-space:nowrap;font-size:11px}#scr-dex .psp-fbtn{flex:0 1 auto;max-width:150px;min-width:0;overflow:hidden}#scr-dex .psp-fbtn span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#scr-dex #dex-rand,#scr-dex #dex-clear{flex:none;padding-left:8px;padding-right:8px}#scr-dex #dex-rand{font-size:0!important;width:36px}#scr-dex #dex-rand img{width:16px;height:16px;margin:0}#scr-dex #dex-count{display:none}#scr-dex .psp-cnt{font-size:11px;opacity:.8;margin-left:6px}',
    '#scr-dex #dex-grid{flex:1;min-height:0;max-height:none!important;height:auto!important;overflow-y:auto!important;grid-template-columns:repeat(auto-fill,minmax(68px,1fr))!important;gap:5px!important;align-content:start;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
    '#scr-dex #dex-grid{grid-auto-rows:92px}#scr-dex #dex-grid .cell{height:92px!important;min-height:0!important;padding:3px 2px 2px!important;overflow:hidden}#scr-dex #dex-grid .cell canvas{width:54px!important;height:47px!important;margin:0 auto}',
    '#scr-dex #dex-grid .cell b{font-size:10px}#scr-dex #dex-grid .cell .no{font-size:9px}',
    '#scr-dex .psp-sheet{display:none;position:absolute;left:0;right:0;top:36px;z-index:5;padding:8px;border-radius:10px;background:#1c2a66;box-shadow:0 6px 18px rgba(0,0,0,.5);max-height:calc(100% - 36px);overflow-y:auto}',
    '#scr-dex .psp-sheet.open{display:block}.psp-sheet-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}',
    '#scr-dex .psp-sheet .filters{flex-wrap:wrap!important;overflow:visible!important;gap:5px;margin:0 0 6px!important}#scr-dex .psp-sheet .chip{font-size:12px}',
    '#scr-dex #dex-detail{min-height:0;overflow-y:auto!important;padding:6px!important}#scr-dex #dex-detail .dex-stage{transform:scale(.85);transform-origin:top center;margin-bottom:-14px}'
  ].join('');


  // ─── Pokédex para teléfono ───
  // La pantalla original apila 3 filas de filtros encima de la lista y deja muy poco para ver Pokémon.
  // Aquí: regiones en una tira deslizable, buscador + tipo + «Filtros» en una sola fila, y los filtros/orden
  // en una hoja que se abre encima de la lista (la lista usa toda la altura). El botón dice qué filtros están puestos.
  var dexHooked = false;
  var hookDex = safe('Pokédex móvil', function () {
    var scr = document.getElementById('scr-dex');
    if (!scr) return;
    var tools = scr.querySelector('.dex-tools'), filters = document.getElementById('dex-filters'), sort = document.getElementById('dex-sort');
    if (!tools || !filters || !sort) return;
    var btn = scr.querySelector('.psp-fbtn');
    if (!btn) {
      btn = el('button', 'btn small psp-fbtn', 'Filtros');
      var sheet = el('div', 'psp-sheet');
      var head = el('div', 'psp-sheet-h', '<b>Filtros y orden</b>');
      var ok = el('button', 'btn small gold', 'Listo');
      head.appendChild(ok);
      sheet.appendChild(head);
      sheet.appendChild(filters);
      sheet.appendChild(sort);
      tools.parentNode.appendChild(sheet);
      var rand = document.getElementById('dex-rand');
      tools.insertBefore(btn, rand || null);
      btn.addEventListener('click', function () { sheet.classList.toggle('open'); });
      ok.addEventListener('click', function () { sheet.classList.remove('open'); });
    }
    // Resumen de lo que está activo (sin contar «Todos» y el orden por número)
    var on = [].slice.call(filters.querySelectorAll('.chip.on')).concat([].slice.call(sort.querySelectorAll('.chip.on')))
      .filter(function (c, i, all) { return !(c.parentNode === filters && c === filters.querySelector('.chip')) && !(c.parentNode === sort && c === sort.querySelector('.chip')); })
      .map(function (c) { return c.textContent.trim(); });
    var ty = document.getElementById('dex-type');   // «Todos los tipos» no cabe: «Tipo: todos»
    if (ty && ty.options[0] && ty.options[0].value === '' && ty.options[0].text !== 'Tipo') ty.options[0].text = 'Tipo';
    var cnt = document.getElementById('dex-count'), h2 = scr.querySelector('.box.wide > .row h2');
    if (cnt && h2) {
      var c = h2.querySelector('.psp-cnt');
      if (!c) { c = el('span', 'psp-cnt'); h2.appendChild(c); }
      if (c.textContent !== '· ' + cnt.textContent) c.textContent = '· ' + cnt.textContent;
    }
    var label = on.length ? 'Filtros · ' + on.join(' · ') : 'Filtros';
    if (btn.dataset.l !== label) { btn.dataset.l = label; btn.innerHTML = '<span>' + label + '</span>'; btn.classList.toggle('gold', on.length > 0); }
  });


  // ─── Próxima evolución junto al HUD (como en PokéBonk) ───
  // Al lado de la vida: flecha, retrato de la evolución (o «?» si hay varias, como Eevee) y el nivel en que llega.
  // Si no evoluciona, dice en qué nivel se hace más fuerte; al final, nada.
  var evoBox = null, evoKey = '';
  var drawEvo = safe('Próxima evolución', function (pl, inRun) {
    var B = window.PSLocal && window.PSLocal.game(), V = B && find(['LEVELS', 'stageAt', 'line', 'preview']);
    if (!evoBox) { evoBox = el('div', 'psp-evo'); document.body.appendChild(evoBox); }
    var ev = pl.evo;
    if (!cfg.evo || !inRun || !V || !ev || ev.stage >= V.LEVELS.length || M.J.active) { evoBox.style.display = 'none'; return; }
    var lvl = V.LEVELS[ev.stage], opts = V.next(pl.dex) || [], data = B._07d519e || find(['setSprite', 'looks', 'data']);
    var dexOf = function (id) { var f = B._e26a824 && B._e26a824[id]; return f && f.dex ? f.dex : id; };
    var key = pl.dex + ':' + ev.stage + ':' + lvl + ':' + opts.join(',') + ':' + (pl.shiny ? 1 : 0);
    if (key !== evoKey) {
      evoKey = key;
      var html = '<span class="ar">➜</span>';
      if (opts.length === 1) {
        var d = dexOf(opts[0]);
        html += '<img src="assets/tienda/fotos-perfil/' + d + '/' + (pl.shiny ? 's/' : '') + 'normal.png" onerror="this.onerror=null;this.src=\'assets/tienda/fotos-perfil/' + d + '/normal.png\'">';
        try { evoBox.title = 'Evoluciona a ' + (B.T ? B.T(data.data(opts[0]).name) : data.data(opts[0]).name) + ' en el Nv. ' + lvl; } catch (e) { /* sin nombre */ }
      } else if (opts.length > 1) html += '<span class="q">?</span>';
      else html += '<span class="q up">▲</span>';
      html += '<b>Nv. ' + lvl + '</b><i><u></u></i>';
      evoBox.innerHTML = html;
      evoBox.classList.toggle('grow', !opts.length);
    }
    var prev = ev.stage > 0 ? V.LEVELS[ev.stage - 1] : 1, k = Math.max(0, Math.min(1, (pl.level - prev + (pl.xpNext ? pl.xp / pl.xpNext : 0)) / Math.max(1, lvl - prev)));
    var bar = evoBox.querySelector('u'); if (bar) bar.style.width = Math.round(k * 100) + '%';
    evoBox.style.display = '';
  });


  // ─── Bayas de repuesto ───
  // El juego guarda una baya de cada clase; si coges otra igual, gasta la que tenías en ese momento (aunque tengas
  // la vida llena y no te cure nada). Aquí la de más se guarda de repuesto (sin límite) y entra sola en cuanto
  // se gasta la que llevas, así que la próxima vez que bajes del 25 % te vuelve a curar.
  var spare = {}, berryHooked = false, healing = false;
  function useSpareHeal(pl) {
    if (!cfg.berries || !spare.heal || !pl || pl.dead || !pl.maxHp || pl.hp / pl.maxHp >= 0.35 || M.G.state !== 'playing') return;
    spare.heal--;
    healing = true;
    try { pl.heal(0.3 * pl.maxHp); window.PSLocal.game().FX.dmgText(pl.x, pl.y - pl.bodyH - 10, '¡Cura guardada!', '#5fe08a', true); } finally { healing = false; }
  }
  var BERRY = { heal: ['Curas', '#5fe08a'], sitrus: ['Zidra', '#ffd23f'], atania: ['Atania', '#ff6f7d'], meloc: ['Meloc', '#7fd0ff'] };
  var hookBerries = safe('Bayas de repuesto', function (pl) {
    if (berryHooked || !pl) return;
    var proto = Object.getPrototypeOf(pl), B = window.PSLocal.game(), T = B.Items && B.Items.TREAT;
    if (!proto || typeof proto.takeTreat !== 'function' || typeof proto.useBerry !== 'function' || !T) return;
    berryHooked = true;
    var take = proto.takeTreat, use = proto.useBerry;
    proto.takeTreat = function (j) {
      if (cfg.berries && this === M.G.player && T[j] && T[j].berry && this.berries && this.berries[j]) {
        spare[j] = (spare[j] || 0) + 1;
        try { B.FX.dmgText(this.x, this.y - this.bodyH - 10, 'Baya ' + (BERRY[j] ? BERRY[j][0] : '') + ' de repuesto ×' + spare[j], '#9ff0c0', true); } catch (e) { /* nada */ }
        return;
      }
      return take.apply(this, arguments);
    };
    // Las bayas de vida del suelo (curan 30 %) con la vida casi llena se perdían: se guardan (hasta 5) y curan
    // solas cuando bajas del 35 %.
    var heal = proto.heal;
    proto.heal = function (amt) {
      if (cfg.berries && this === M.G.player && !this.dead && this.maxHp > 0 && Math.abs(amt - 0.3 * this.maxHp) < 1e-6
          && this.hp / this.maxHp >= 0.85 && !healing && (spare.heal || 0) < 5) {
        spare.heal = (spare.heal || 0) + 1;
        try { B.FX.dmgText(this.x, this.y - this.bodyH - 10, 'Cura guardada ×' + spare.heal, '#5fe08a', true); } catch (e) { /* nada */ }
        return;
      }
      return heal.apply(this, arguments);
    };
    proto.useBerry = function (j) {
      var had = this.berries && this.berries[j];
      var r = use.apply(this, arguments);
      if (had && this === M.G.player && this.berries && !this.berries[j] && spare[j] > 0) { spare[j]--; this.berries[j] = true; }
      return r;
    };
  });


  // ─── Bayas curativas del suelo guardadas ───
  // Las bayas verdes que sueltan los enemigos curan un 30 % al momento: con la vida casi llena se perdían.
  // Ahora, si no te hacen falta, se guardan (sin límite) y se comen solas al bajar del 40 % de vida.
  var healStock = 0, healT = 0, pickHooked = false;
  var hookPickups = safe('Bayas curativas guardadas', function () {
    if (pickHooked) return;
    var P = find(['dropXp', 'pullAll', 'promote', 'removeId']);
    if (!P || typeof P.update !== 'function') return;
    pickHooked = true;
    var up = P.update;
    P.update = function (dt, players, onTake) {
      if (typeof onTake !== 'function') return up.apply(this, arguments);
      return up.call(this, dt, players, function (it, who) {
        if (cfg.berries && it && it.kind === 'heal' && who && M.G && who === M.G.player && !who.dead && who.hp >= who.maxHp * 0.95) {
          healStock++;
          try { window.PSLocal.game().FX.dmgText(who.x, who.y - who.bodyH - 10, 'Baya guardada ×' + healStock, '#5fe08a', true); } catch (e) { /* nada */ }
          return;
        }
        return onTake.apply(this, arguments);
      });
    };
  });
  var eatStock = safe('Bayas curativas (usar)', function (pl) {
    if (!cfg.berries || !healStock || !pl || pl.dead || M.G.state !== 'playing') return;
    var t = M.G.time;
    if (t - healT < 1 || pl.hp >= pl.maxHp * 0.4) return;
    healT = t; healStock--;
    pl.heal(pl.maxHp * 0.3);
    try { var B = window.PSLocal.game(); B.FX.ring(pl.x, pl.y, 6, 60, '#5fe08a', 0.4, 3); B.FX.dmgText(pl.x, pl.y - pl.bodyH - 10, '¡Baya! +30 %', '#5fe08a', true); } catch (e) { /* nada */ }
  });

  // ─── Esferas automáticas ───
  // Las esferas (Soporesfera, Ralentosfera, Rafagaesfera, Focosfera, Luminosfera, Rapidosfera) se usan solas
  // cuando hacen falta: rodeado o con poca vida, con un jefe cerca, o con la pantalla llena de enemigos.
  var orbT = 0;
  var autoOrbs = safe('Esferas automáticas', function (pl) {
    var S = find(['SLOTS', 'STACK', 'useSelected', 'canTake']);
    if (!cfg.autoOrbs || !S || !pl || pl.dead || M.G.state !== 'playing' || !pl.orbs) return;
    var now = M.G.time;
    if (now - orbT < 1.2) return;
    var slots = pl.orbs, has = function (id) { for (var i = 0; i < slots.length; i++) if (slots[i] && slots[i].id === id) return i; return -1; };
    var en = M.E.all() || [], near = 0, close = 0, onScreen = 0, boss = false;
    for (var i = 0; i < en.length; i++) {
      var e = en[i];
      if (e.dead) continue;
      var d2 = (e.x - pl.x) * (e.x - pl.x) + (e.y - pl.y) * (e.y - pl.y);
      if (d2 < 90 * 90) close++;
      if (d2 < 170 * 170) near++;
      if (d2 < 520 * 520) onScreen++;
      if ((e.boss || e.legend) && d2 < 380 * 380) boss = true;
    }
    var hp = pl.maxHp ? pl.hp / pl.maxHp : 1, pick = [], why = '';
    if (hp < 0.3 && (near >= 2 || boss)) { pick = ['slumber', 'blowback', 'slow', 'quick']; why = 'poca vida'; }
    else if (close >= 6 || near >= 14) { pick = ['blowback', 'slow', 'slumber']; why = 'rodeado'; }
    else if (boss && hp < 0.6) { pick = ['slow', 'focus']; why = 'jefe cerca'; }
    else if (boss) { pick = ['focus']; why = 'jefe cerca'; }
    else if (onScreen >= 30) { pick = ['luminous']; why = 'muchos enemigos'; }
    for (var k = 0; k < pick.length; k++) {
      var idx = has(pick[k]);
      if (idx < 0) continue;
      if (pick[k] === 'focus' || pick[k] === 'luminous' || pick[k] === 'quick') { if (pl.orbBuff && pl.orbBuff[pick[k]] > 0) continue; }
      orbT = now;
      var name = slots[idx].id;
      try { S.use(pl, idx); } catch (e) { return; }
      var L = S.BY && S.BY[name];
      toast('Auto: ' + (L ? L.name : name) + ' (' + why + ')', L ? L.col : '#ffd23f');
      return;
    }
  });

  // ─── Botón de correr ───
  // Un acelerón de vez en cuando: +60 % de velocidad 3 s, se recarga en 20 s (botón en pantalla o tecla Mayús).
  var sprint = { btn: null, until: 0, ready: 0, on: false };
  var DUR = 3, CD = 20, K = 1.6;
  function sprintGo() {
    if (!M.G || M.G.state !== 'playing') return;
    var t = M.G.time;
    if (t < sprint.ready) return;
    sprint.until = t + DUR; sprint.ready = t + CD;
    try { var pl = M.G.player; window.PSLocal.game().FX.ring(pl.x, pl.y, 6, 50, '#ffb24d', 0.4, 3); } catch (e) { /* nada */ }
  }
  document.addEventListener('keydown', function (e) { if (cfg.sprint && (e.key === 'Shift')) sprintGo(); });
  var tickSprint = safe('Correr', function (pl, inRun) {
    if (!sprint.btn) {
      sprint.btn = el('button', 'psp-sprint', '<b>Correr</b><i></i>');
      sprint.btn.addEventListener('touchstart', function (e) { e.preventDefault(); e.stopPropagation(); sprintGo(); }, { passive: false });
      sprint.btn.addEventListener('click', function (e) { e.stopPropagation(); sprintGo(); });
      document.body.appendChild(sprint.btn);
    }
    sprint.btn.style.display = cfg.sprint && inRun && M.G.state === 'playing' ? '' : 'none';
    if (!inRun) { sprint.until = sprint.ready = 0; }
    var t = M.G.time, active = inRun && t < sprint.until;
    if (active) {
      if (pl.__pspSpr !== pl.spdMul) { pl.spdMul *= K; pl.__pspSpr = pl.spdMul; }
    } else if (pl.__pspSpr != null) {
      if (pl.spdMul === pl.__pspSpr) pl.spdMul /= K;
      pl.__pspSpr = null;
    }
    var left = Math.max(0, sprint.ready - t), f = left > 0 ? 1 - left / CD : 1;
    sprint.btn.classList.toggle('ready', f >= 1);
    sprint.btn.classList.toggle('active', active);
    sprint.btn.style.setProperty('--f', String(Math.round(f * 100)));
  });

  // Repuestos visibles junto a la próxima evolución
  var spareBox = null;
  var drawSpare = safe('Bayas de repuesto (vista)', function (inRun) {
    if (!spareBox) { spareBox = el('div', 'psp-spare'); document.body.appendChild(spareBox); }
    var html = '';
    if (cfg.berries && inRun && healStock) html += '<span style="color:#5fe08a">● Bayas ×' + healStock + '</span>';
    if (cfg.berries && inRun) for (var j in spare) if (spare[j] > 0) html += '<span style="color:' + (BERRY[j] ? BERRY[j][1] : '#fff') + '">● ' + (BERRY[j] ? BERRY[j][0] : j) + ' +' + spare[j] + '</span>';
    if (spareBox.innerHTML !== html) spareBox.innerHTML = html;
    spareBox.style.display = html ? '' : 'none';
  });


  // ─── Cobrar todo (como en DB Survivors) ───
  // Al acabar la partida y en Misiones: un botón cobra de golpe todas las misiones completadas; los logros nuevos
  // de la partida se listan (el juego ya los paga al momento). En el menú, Misiones lleva un aviso rojo con cuántas hay.
  var achAtStart = null;
  function questMod() { return find(['pending', 'claim', 'checkAch', 'grant']); }
  function saveObj() { var B = window.PSLocal.game(), S = B && B._8a4e40d; if (S && S.save) return S.save; var m = find(['register', 'login', 'commit']); return m && m.save; }
  function readyMissions() {
    var sv = saveObj(), Q = questMod();
    if (!sv || !sv.missions || !Q) return [];
    var out = [];
    (sv.missions.daily || []).forEach(function (m) { if (Q.done(m) && !m.claimed) out.push([m, false]); });
    (sv.missions.weekly || []).forEach(function (m) { if (Q.done(m) && !m.claimed) out.push([m, true]); });
    return out;
  }
  function claimAll() {
    var Q = questMod(), sv = saveObj(), list = readyMissions();
    if (!Q || !list.length) return null;
    var t = sv.tickets || {}, before = { c: sv.coins || 0, t1: t.t1 || 0, t10: t.t10 || 0 }, n = 0;
    list.forEach(function (x) { try { if (Q.claim(x[0], x[1])) n++; } catch (e) { /* sigue con las demás */ } });
    var t2 = sv.tickets || {}, got = { n: n, c: (sv.coins || 0) - before.c, t1: (t2.t1 || 0) - before.t1, t10: (t2.t10 || 0) - before.t10 };
    var B = window.PSLocal.game();
    try { B.UI.refreshCoins(); } catch (e) { /* nada */ }
    toast('¡Cobrado! ' + n + (n === 1 ? ' misión' : ' misiones') + ': ' + [got.c ? got.c + ' monedas' : '', got.t1 ? got.t1 + ' tickets' : '', got.t10 ? got.t10 + ' tickets ×10' : ''].filter(Boolean).join(', '), '#5fe08a');
    return got;
  }
  function achNames(ids) {
    var B = window.PSLocal.game(), list = (B._4600659 && B._4600659.LIST) || [];
    var by = {}; list.forEach(function (a) { by[a.id] = a; });
    return ids.map(function (id) { var a = by[id]; return a ? (B.T ? B.T(a.name) : a.name) : id; });
  }
  var hookRewards = safe('Cobrar todo', function () {
    var n = readyMissions().length;
    // Aviso en el menú
    var tile = $('.menu-list [data-go="goals"]');
    if (tile) {
      var b = tile.querySelector('.psp-badge');
      if (!b) { b = el('span', 'psp-badge'); tile.appendChild(b); }
      b.textContent = n ? String(n) : '';
      b.style.display = n ? '' : 'none';
    }
    var tab = $('#goals-tabs [data-tab="missions"]');
    if (tab) {
      var tb = tab.querySelector('.psp-badge');
      if (!tb) { tb = el('span', 'psp-badge in'); tab.appendChild(tb); }
      tb.textContent = n ? String(n) : '';
      tb.style.display = n ? '' : 'none';
    }
    // Botón en Misiones
    var body = document.getElementById('goals-body');
    if (body && visible('scr-goals')) {
      var bt = body.querySelector('.psp-claim');
      if (n && !bt) {
        bt = el('button', 'btn gold psp-claim', 'Cobrar todo (' + n + ')');
        bt.addEventListener('click', function () { claimAll(); var t = $('#goals-tabs .tab.on'); if (t) t.click(); });
        body.insertBefore(bt, body.firstChild);
      } else if (bt && !n) bt.remove();
      else if (bt && bt.textContent !== 'Cobrar todo (' + n + ')') bt.textContent = 'Cobrar todo (' + n + ')';
    }
    // Fin de partida
    var overScr = document.getElementById('scr-over');
    if (overScr && visible('scr-over')) {
      var box = overScr.querySelector('.psp-over');
      if (!box) {   // en la columna de botones, justo debajo de «Volver a jugar»
        box = el('div', 'psp-over');
        var again = document.getElementById('over-again'), back = document.getElementById('over-back');
        if (again && again.parentNode) again.parentNode.insertBefore(box, again.nextSibling);
        else if (back && back.parentNode) back.parentNode.insertBefore(box, back);
        else (overScr.querySelector('.box') || overScr).appendChild(box);
      }
      var sv = saveObj(), nowAch = sv && sv.ach ? Object.keys(sv.ach) : [];
      var fresh = achAtStart ? nowAch.filter(function (id) { return achAtStart.indexOf(id) < 0; }) : [];
      var key = n + '|' + fresh.join(',');
      if (box.dataset.k !== key) {
        box.dataset.k = key;
        var h = '';
        if (fresh.length) h += '<div class="l">🏅 Logros nuevos (ya cobrados): ' + achNames(fresh).join(', ') + '</div>';
        if (n) h += '<div class="l">✔ ' + n + (n === 1 ? ' misión lista para cobrar' : ' misiones listas para cobrar') + '</div><button class="btn gold psp-claim2">Cobrar todo</button>';
        box.innerHTML = h;
        box.style.display = h ? '' : 'none';
        var c2 = box.querySelector('.psp-claim2');
        if (c2) c2.addEventListener('click', function () { claimAll(); box.dataset.k = ''; });
      }
    }
  });


  // ─── Potencia en las cartas de movimientos ───
  // Al aprender (subir de nivel, Quitamovimientos) sale la potencia del ataque: daño por golpe, golpes, recarga y
  // daño por segundo. Al mejorar uno que ya tienes: antes → después. Es la potencia base del ataque; el daño real
  // también sube con tu Ataque/At. Esp., tus mejoras y la eficacia de tipo.
  var nameMap = null;
  function moveMod() { return find(['BY_ID', 'instance', 'levelUp', 'nextUpText']); }
  function movesByName() {
    var Mv = moveMod(), B = window.PSLocal.game();
    if (!Mv) return null;
    if (!nameMap) {
      nameMap = {};
      for (var id in Mv.BY_ID) { var d = Mv.BY_ID[id]; if (d && d.name) { nameMap[d.name] = id; try { nameMap[B.T(d.name)] = id; } catch (e) { /* nada */ } } }
    }
    return nameMap;
  }
  function pw(m) { return { d: m.dmg || 0, n: m.count || 1, cd: m.cd || 1, p: m.pierce || 0, dps: (m.dmg || 0) * (m.count || 1) / (m.cd || 1) }; }
  function n1(x) { return (Math.round(x * 100) / 100).toString().replace('.', ','); }
  var cardPower = safe('Potencia en las cartas', function (pl) {
    if (!cfg.power) return;
    var Mv = moveMod(), map = movesByName();
    if (!Mv || !map) return;
    var cards = document.querySelectorAll('section.scr:not(.hidden) .card');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], nm = c.querySelector('.nm');
      if (!nm || c.dataset.pspPw === nm.textContent) continue;
      c.dataset.pspPw = nm.textContent;
      var old = c.querySelector('.psp-pw'); if (old) old.remove();
      var title = (nm.firstChild && nm.firstChild.nodeType === 3 ? nm.firstChild.textContent : nm.textContent).trim().replace(/\s*\+$/, '');
      var id = map[title];
      if (!id || !Mv.BY_ID[id]) continue;
      var def = Mv.BY_ID[id], own = null;
      (pl && pl.moves || []).forEach(function (m) { if (m && m.id === id) own = m; });
      var html = '';
      if (!def.dmg) continue;   // de apoyo (Danza Espada…): ya dice que no hace daño
      if (own && !own.evolved && own.lvl >= def.maxLvl && Mv.evolve) {   // carta de evolución del ataque (+)
        var ev = Object.assign({}, own);
        try { Mv.evolve(ev); } catch (e) { ev = null; }
        if (ev && ev.evolved) {
          var a0 = pw(own), b0 = pw(ev), p0 = [];
          if (Math.abs(b0.d - a0.d) > 0.05) p0.push('Daño ' + Math.round(a0.d) + ' → <b>' + Math.round(b0.d) + '</b>');
          if (b0.n !== a0.n) p0.push('Golpes ' + a0.n + ' → <b>' + b0.n + '</b>');
          if (Math.abs(b0.cd - a0.cd) > 0.005) p0.push('Recarga ' + n1(a0.cd) + ' s → <b>' + n1(b0.cd) + ' s</b>');
          if (b0.p !== a0.p) p0.push('Perfora ' + a0.p + ' → <b>' + b0.p + '</b>');
          p0.push('Daño/s ' + Math.round(a0.dps) + ' → <b>' + Math.round(b0.dps) + '</b> (' + (b0.dps >= a0.dps ? '+' : '') + Math.round((b0.dps / Math.max(0.01, a0.dps) - 1) * 100) + ' %)');
          html = 'Al evolucionar: ' + p0.join(' · ');
        }
      } else if (own && own.lvl < def.maxLvl && !/Nuevo|New/i.test(nm.textContent)) {
        var a = pw(Mv.instance(id, own.lvl)), b = pw(Mv.instance(id, own.lvl + 1)), parts = [];
        if (Math.abs(b.d - a.d) > 0.05) parts.push('Daño ' + Math.round(a.d) + ' → <b>' + Math.round(b.d) + '</b>');
        if (b.n !== a.n) parts.push('Golpes ' + a.n + ' → <b>' + b.n + '</b>');
        if (Math.abs(b.cd - a.cd) > 0.005) parts.push('Recarga ' + n1(a.cd) + ' s → <b>' + n1(b.cd) + ' s</b>');
        if (b.p !== a.p) parts.push('Perfora ' + a.p + ' → <b>' + b.p + '</b>');
        parts.push('Daño/s ' + Math.round(a.dps) + ' → <b>' + Math.round(b.dps) + '</b> (' + (b.dps >= a.dps ? '+' : '') + Math.round((b.dps / Math.max(0.01, a.dps) - 1) * 100) + ' %)');
        html = 'Nv. ' + own.lvl + ' → ' + (own.lvl + 1) + ': ' + parts.join(' · ');
      } else {
        var x = pw(Mv.instance(id, 1));
        html = 'Potencia ' + Math.round(x.d) + (x.n > 1 ? ' ×' + x.n : '') + ' · cada ' + n1(x.cd) + ' s' + (x.p ? ' · perfora ' + x.p : '') + ' · <b>' + Math.round(x.dps) + ' daño/s</b>';
        if (own) html += ' <i>(Nv. ' + own.lvl + ' ahora: ' + Math.round(pw(own).dps) + ' daño/s)</i>';
      }
      if (!html) continue;
      var box = el('div', 'psp-pw', html);
      (c.querySelector('.txt') || c).appendChild(box);
    }
  });


  // ─── Gacha: «Usar todos» sin animación ───
  // Gasta todos los tickets del banner elegido de golpe (primero los ×10, luego los normales de 10 en 10, que es como
  // se garantiza el épico de cada tanda) y enseña un resumen: nuevos, shinies y monedas por repetidos.
  function gachaAll() {
    var B = window.PSLocal.game(), G = B.Gacha, sv = saveObj();
    var on = $('#gacha-gens .gen-tab.on'), gen = on ? +on.dataset.gen : 1;
    if (!G || !sv) return;
    var res = [], coins0 = sv.coins || 0, guard = 0, r, own0 = Object.assign({}, sv.owned || {}), sh0 = Object.assign({}, sv.shiny || {});
    while (guard++ < 500 && (r = G.pull(sv, 10, gen, 't10'))) res = res.concat(r);
    while (guard++ < 1000 && (r = G.pull(sv, 10, gen, 't1'))) res = res.concat(r);
    if (!res.length) { toast('No te alcanzan los tickets para una tirada ×10', '#ff6f7d'); return; }
    try { (find(['register', 'login', 'commit'])).commit(true); } catch (e) { /* se guarda al salir */ }
    try { B.UI.refreshCoins(); } catch (e) { /* nada */ }
    var news = Object.keys(sv.owned || {}).filter(function (d) { return !own0[d]; }).map(function (d) { return { dex: +d, shiny: !!(sv.shiny && sv.shiny[d] && !sh0[d]) }; });
    var shinies = Object.keys(sv.shiny || {}).filter(function (d) { return !sh0[d]; }).map(function (d) { return { dex: +d, shiny: true }; });
    var names = function (l) { return l.map(function (x) { try { return B.T(B._016f809[x.dex].name) + (x.shiny ? ' ✦' : ''); } catch (e) { return '#' + x.dex; } }); };
    var box = el('div', 'psp-panel');
    box.innerHTML = '<div class="box psp-box" style="height:auto;max-height:90vh"><div class="psp-top"><b>Gacha · ' + res.length + ' tiradas</b><div class="psp-tabs"></div><button class="btn small gold" data-a="ok">Listo</button></div><div class="psp-body">'
      + '<p class="psp-sum">' + news.length + ' nuevos · ' + shinies.length + ' shiny · +' + ((sv.coins || 0) - coins0) + ' monedas por repetidos</p>'
      + (news.length ? '<p><b>Nuevos:</b> ' + names(news).join(', ') + '</p>' : '<p class="psp-empty">Ninguno nuevo esta vez.</p>')
      + (shinies.length ? '<p><b>Shiny:</b> ' + names(shinies).join(', ') + '</p>' : '') + '</div></div>';
    box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[data-a="ok"]')) { box.remove(); if (on) on.click(); } });
    document.body.appendChild(box);
  }
  var hookGacha = safe('Gacha: usar todos', function () {
    var p10 = document.getElementById('pull-10');
    if (!p10 || !visible('scr-gacha') || document.getElementById('psp-gall')) return;
    var b = el('button', 'btn grow psp-gall', 'Usar todos');
    b.id = 'psp-gall';
    b.title = 'Gasta todos tus tickets en este banner, sin animación';
    b.addEventListener('click', function () { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Usar todos'; gachaAll(); } else { b.dataset.sure = 1; b.textContent = '¿Todos? Toca otra vez'; setTimeout(function () { delete b.dataset.sure; b.textContent = 'Usar todos'; }, 3000); } });
    p10.parentNode.appendChild(b);
  });

  // ─── Mejoras: «Subir todo» ───
  // Compra todas las mejoras que te alcancen para el Pokémon elegido, de la más barata a la más cara.
  function upgAll() {
    var bought = 0, spent = 0, skip = {};
    var rowName = function (btn) { var r = btn.closest('.upg-item'); var b = r && r.querySelector('b'); return b ? b.textContent : ''; };
    var guard = 0;
    (function step() {
      if (guard++ >= 300) return done();
      var btns = [].slice.call(document.querySelectorAll('#upg-list [data-buy]')).filter(function (x) { return !x.disabled && !skip[rowName(x)]; });
      if (!btns.length) return done();
      btns.sort(function (a, b) { return (parseInt(a.textContent.replace(/\D/g, ''), 10) || 0) - (parseInt(b.textContent.replace(/\D/g, ''), 10) || 0); });
      var sv = saveObj(), before = sv ? sv.coins : 0, nm = rowName(btns[0]);
      if (sv && (parseInt(btns[0].textContent.replace(/\D/g, ''), 10) || 0) > sv.coins) return done();   // la más barata ya no alcanza
      btns[0].click();
      var open = [].slice.call(document.querySelectorAll('section.scr')).filter(function (x) { return !x.classList.contains('hidden') && getComputedStyle(x).display !== 'none'; });
      if (open.length && open[open.length - 1].id !== 'scr-upgrades') { var back = open[open.length - 1].querySelector('[data-back],.btn.ghost'); if (back) back.click(); }
      if (!sv || sv.coins >= before) skip[nm] = 1;   // esta pide elegir algo (p. ej. movimiento inicial): se deja a mano
      else { bought++; spent += before - sv.coins; }
      setTimeout(step, 160);   // el juego no deja comprar dos veces seguidas sin una pausa
    })();
    function done() { toast(bought ? 'Subidas ' + bought + ' mejoras por ' + spent + ' monedas' : 'No te alcanza para ninguna mejora', bought ? '#5fe08a' : '#ff6f7d'); }
  }
  var hookUpg = safe('Mejoras: subir todo', function () {
    var list = document.getElementById('upg-list');
    if (!list || !visible('scr-upgrades') || document.getElementById('psp-uall')) return;
    var b = el('button', 'btn small gold psp-uall', 'Subir todo');
    b.id = 'psp-uall';
    b.addEventListener('click', function () { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Subir todo'; upgAll(); } else { b.dataset.sure = 1; b.textContent = '¿Seguro? Toca otra vez'; setTimeout(function () { delete b.dataset.sure; b.textContent = 'Subir todo'; }, 3000); } });
    var sel = document.getElementById('upg-mon');
    (sel && sel.parentNode ? sel.parentNode : list.parentNode).appendChild(b);
  });

  window.PSPlus = { gachaAll: gachaAll, upgAll: upgAll, stock: function () { return healStock; }, claimAll: claimAll, readyMissions: readyMissions, modules: M, spare: spare, sprint: sprint, failed: failed, endless: endless, cfg: cfg };   // para revisar desde las pruebas

  // ─── Todas las evoluciones a elegir ───
  // Con varias evoluciones (Eevee, Ralts, Tyrogue…) el juego enseña 3-4 al azar. Aquí salen todas (y sus formas).
  var evoHooked = false;
  var hookEvoAll = safe('Todas las evoluciones', function () {
    if (evoHooked) return;
    var EV = find(['LEVELS', 'stageAt', 'setLook', 'due']);
    if (!EV) return;
    evoHooked = true;
    var due = EV.due;
    EV.due = function () {
      var r = due.apply(this, arguments);
      if (r && Array.isArray(r.opts) && Array.isArray(r.all) && r.all.length) {
        var F = find(['RIFT', 'carry', 'setSprite', 'of']), all = [];
        r.all.forEach(function (d) {
          all.push(d);
          try { if (F && F.of) F.of(d, 'stat').filter(function (x) { return x.evo; }).forEach(function (x) { all.push(x.form); }); } catch (e) { /* nada */ }
        });
        all = all.filter(function (v, i) { return all.indexOf(v) === i; });
        if (all.length > r.opts.length) r.opts = all;
      }
      return r;
    };
  });

  // ─── Compañero: solo primeras formas ───
  // Solo se juega con la primera forma de cada línea (Pichu, Charmander, Ralts…); las evoluciones se ganan en la
  // partida. Si tienes cualquier Pokémon de una línea (aunque sea la evolución), puedes elegir su primera forma.
  // Si el compañero guardado es una evolución, pasa a su primera forma.
  var dexTable = null;
  function dexData() {
    if (dexTable) return dexTable;
    var B = window.PSLocal.game();
    for (var k in B) { var o = B[k]; if (o && typeof o === 'object' && o[25] && o[25].name === 'Pikachu' && o[25].types && o[133]) return (dexTable = o); }
    return null;
  }
  function baseOf(d) { var EV = find(['LEVELS', 'stageAt', 'setLook']); var l = EV && EV.line(+d); return l && l.length ? l[0] : +d; }
  function nameOf(d) { var D = dexData(), B = window.PSLocal.game(); var n = D && D[d] ? D[d].name : '#' + d; try { return B.T(n); } catch (e) { return n; } }
  var hookPartnerBase = safe('Compañero: primeras formas', function () {
    var sv = saveObj(), A = find(['openDex', 'backToDex', 'choosePartner', 'pickMode']);
    if (!sv || !sv.owned || !A) return;
    // 1) compañero guardado evolucionado → su primera forma
    if (sv.partner && baseOf(sv.partner) !== sv.partner) {
      var from = sv.partner, to = baseOf(from);
      A.choosePartner(to, false);
      toast('Tu compañero es ' + nameOf(to) + ' (primera forma de ' + nameOf(from) + '). Evoluciona en la partida.', '#ffd23f');
      if (visible('scr-dex')) try { A.backToDex(from); } catch (e) { /* nada */ }
    }
    // 2) ficha de la Pokédex
    var det = visible('scr-dex') && $('#dex-detail');
    if (!det) return;
    var h3 = det.querySelector('h3'), D = dexData();
    if (!h3 || !D || det.querySelector('.psp-basepick')) return;
    var nm = h3.textContent.trim(), W = 0, num = /N[º°o]\s*(\d+)/.exec(det.textContent);
    for (var d in D) if (D[d] && nameOf(d) === nm) { W = +d; break; }
    if (!W && num && D[+num[1]]) W = +num[1];   // sin ver todavía («???»): por su número
    if (!W) return;
    var base = baseOf(W), pick = det.querySelector('#dex-pick');
    var lineOwned = Object.keys(sv.owned).some(function (k) { return sv.owned[k] && baseOf(+k) === base; });
    var isPartner = sv.partner === base;
    var mk = function (html, cls) { var b = el('button', 'btn ' + cls + ' psp-basepick', html); b.style.width = '100%'; return b; };
    var choose = function () {
      A.choosePartner(base, false);
      toast(nameOf(base) + ' es ahora tu compañero', '#5fe08a');
      try { A.backToDex(W); } catch (e) { /* nada */ }
    };
    if (base !== W) {   // forma evolucionada: no se elige; se ofrece su primera forma
      var note = el('p', 'sub center psp-basepick', 'Solo se elige la primera forma: ' + nameOf(base) + '. ' + (nm === '???' ? 'Esta evolución' : nameOf(W)) + ' se consigue evolucionando en la partida.');
      var btn = isPartner ? mk(nameOf(base) + ' es tu compañero', 'grow') : lineOwned ? mk('Elegir a ' + nameOf(base), 'gold') : null;
      if (btn && isPartner) btn.disabled = true;
      if (btn && !isPartner) btn.onclick = choose;
      var old = pick || [].slice.call(det.querySelectorAll('button')).find(function (b) { return /compañero/i.test(b.textContent); });
      if (old) old.replaceWith(note); else det.appendChild(note);
      if (btn) note.after(btn);
    } else if (!sv.owned[W] && isPartner) {
      var b3 = mk('Es tu compañero', 'grow'); b3.disabled = true; det.appendChild(b3);
    } else if (!sv.owned[W] && lineOwned) {   // primera forma sin tener, pero tienes su línea
      var b2 = mk(nm === '???' ? 'Elegir de compañero' : 'Elegir a ' + nameOf(W), 'gold');
      b2.onclick = choose;
      var n2 = el('p', 'sub center psp-basepick', 'Tienes su línea evolutiva: puedes jugar con su primera forma.');
      det.appendChild(n2); det.appendChild(b2);
    }
  });

  // ─── Golpear objetos ───
  // El juego solo apunta a rocas, calabazas, etc. cuando no hay ningún enemigo a ~500 px, así que casi nunca las
  // rompe a propósito. Aquí tu Pokémon golpea solo el objeto rompible que tenga al lado (cada 0,45 s), sin dejar de
  // atacar a los enemigos. El golpe usa el tipo y la fuerza de tu mejor ataque.
  var breakT = -1;
  var autoBreak = safe('Golpear objetos', function (pl) {
    if (!cfg.breakProps || !pl || pl.dead || M.G.state !== 'playing') return;
    var W = find(['nearestBreakable', 'damageProp', 'propsInCircle']);
    if (!W) return;
    var N = find(['puppets', 'xpFactor', 'sealOf']);
    if (N && N.active && !N.isHost) return;   // en grupo lo decide el anfitrión
    var now = M.G.time;
    if (now >= breakT && now - breakT < 0.45) return;
    var best = null, bd = Infinity;
    W.propsInCircle(pl.x, pl.y, 90 + (pl.r || 0)).forEach(function (p) {
      if (!p.solid || !p.destructible || !(p.hp > 0) || p.type === 'grass') return;
      var d = (p.x - pl.x) * (p.x - pl.x) + (p.y - pl.y) * (p.y - pl.y);
      if (d < bd) { bd = d; best = p; }
    });
    if (!best) return;
    breakT = now;
    var B = window.PSLocal.game(), mv = null, dmg = 0;
    (pl.moves || []).forEach(function (m) {
      var v = (m.dmg || 0) * (m.count || 1) * (pl.atkFor ? pl.atkFor(m) : 1);
      if (v > dmg) { dmg = v; mv = m; }
    });
    dmg = Math.max(8, dmg * 0.6);
    var col = (mv && B.U && B.U.TYPE_COLOR[mv.type]) || '#ffffff';
    try {
      var vis = find(['forMove', 'forType', 'spins']);
      B.FX.slash(pl.x, pl.y - (pl.bodyH || 20) * 0.5, Math.atan2(best.y - pl.y, best.x - pl.x), Math.sqrt(bd) + (best.r || 8), 1.1, col, vis && mv ? vis.forMove(mv) : undefined);
    } catch (e) { /* sin efecto visual */ }
    W.damageProp(best, dmg, col);
  });

  // ─── Guardar partida y salir / Continuar ───
  // En la pausa, «Guardar y salir» guarda la partida (tiempo, nivel, ataques con sus mejoras, evolución, objetos,
  // esferas, bayas, estadísticas, derrotados, monedas recogidas…) y vuelve al menú sin cobrar nada. En el menú,
  // «▶ Continuar» (dentro de Jugar) la retoma donde estaba, en un mapa nuevo; el premio se cobra entero al final.
  // Además, si la app se cierra a mitad de partida (Android la mata en segundo plano), se ofrece seguirla.
  // Los tickets y caramelos ya se cobran al recogerlos, así que no se guardan (no se pagan dos veces).
  // No se guarda en grupo, en el desafío, en el modo streamer ni durante grietas, Eternatus o el Juicio.
  var runId = 0, quitting = false, pendingPlus = null;
  function rsKey(auto) {
    var s = '';
    try { s = JSON.parse(localStorage.getItem('ps.session') || '""') || ''; } catch (e) { /* nada */ }
    return (auto ? 'runauto.' : 'runsave.') + (s || 'local');
  }
  function getRS(auto) { return load(rsKey(auto), null); }
  function setRS(auto, v) { if (v) save(rsKey(auto), v); else try { localStorage.removeItem(LS + rsKey(auto)); } catch (e) { /* nada */ } }
  function newestRS() {
    var a = getRS(false), b = getRS(true);
    if (b && runId && b.runId === runId && M.G && M.G.state !== 'ui' && M.G.state !== 'over') b = null;   // la de esta misma partida
    return a && b ? (b.at > a.at ? b : a) : a || b;
  }
  function commitSave() { try { var S = find(['register', 'login', 'commit']); if (S) S.commit(); } catch (e) { /* nada */ } }
  var SKIP = {
    x: 1, y: 1, anim: 1, moves: 1, slots: 1, banned: 1, bind: 1, abil: 1, target: 1, power: 1, epowers: 1, _trail: 1, _trailAt: 1,
    wornTrail: 1, masterAura: 1, dead: 1, invuln: 1, flash: 1, frozen: 1, svx: 1, svy: 1, _vx: 1, _vy: 1, _px: 1, _py: 1, _fxSeed: 1,
    manualAim: 1, aim: 1, moveAngle: 1, walking: 1, inLiquid: 1, t1: 1, t10: 1, candy: 1, uid: 1, coopHost: 1, remote: 1, abilId: 1,
    startDex: 1, startShiny: 1, dex: 1, form: 1, shiny: 1, scale: 1, r: 1, bodyH: 1
  };
  function plain(v, d) {
    if (v == null) return true;
    var t = typeof v;
    if (t === 'number') return isFinite(v);
    if (t === 'string' || t === 'boolean') return true;
    if (t !== 'object' || d > 6) return false;
    var p = Object.getPrototypeOf(v);
    if (p !== Object.prototype && p !== Array.prototype) return false;
    for (var k in v) if (!plain(v[k], d + 1)) return false;
    return true;
  }
  function copy(v) { return JSON.parse(JSON.stringify(v)); }
  function cantSave() {
    var B = window.PSLocal.game(), pl = M.G && M.G.player, st = M.G && M.G.state;
    if (!pl || st === 'ui' || st === 'over') return 'fuera de una partida';
    if (pl.dead) return 'con tu Pokémon debilitado';
    var N = find(['puppets', 'xpFactor', 'sealOf']);
    if ((N && N.active) || pl.uid) return 'en una partida en grupo';
    var CH = find(['CONDS', 'monFor', 'prize']);
    if (CH && CH.active) return 'en el desafío semanal';
    if (B.Streamer && B.Streamer.on) return 'en el modo streamer';
    if (M.R && M.R.inArena) return 'dentro de una grieta';
    if (M.X && (M.X.active || M.X.cinematic)) return 'durante Eternatus';
    if (M.J && (M.J.active || M.J.fighting || M.J.cinematic)) return 'durante el Juicio';
    return '';
  }
  function snapshot(auto) {
    var pl = M.G.player, P = {}, sv = saveObj();
    for (var k in pl) {
      if (SKIP[k] || typeof pl[k] === 'function') continue;
      if (plain(pl[k], 0)) P[k] = copy(pl[k]);
    }
    var moves = pl.moves.map(function (m) {
      var o = {};
      for (var k in m) if (k !== 'def' && k !== 't' && k !== 'castAt' && plain(m[k], 0)) o[k] = copy(m[k]);
      return o;
    });
    return {
      v: 1, at: Date.now(), auto: !!auto, runId: runId, t: M.G.time, mode: sv && sv.mode,
      startDex: pl.startDex, startShiny: !!pl.startShiny, dex: pl.dex, form: pl.form || 0, abilId: pl.abilId,
      skin: (pl.anim && pl.anim.skin) || null, name: (pl.mon && pl.mon.name) || '',
      P: P, moves: moves, slots: pl.slots.map(function (g) { return g.map(function (m) { return pl.moves.indexOf(m); }); }),
      active: pl.active, banned: Array.from(pl.banned || []), bind: plain(pl.bind, 0) ? copy(pl.bind) : null,
      epowers: (pl.epowers || []).filter(function (e) { return plain(e, 0); }).map(copy),
      plus: { endless: endless.on, nextBoss: endless.nextBoss, spare: copy(spare), healStock: healStock }
    };
  }
  function goMenu() { var F = find(['goMenu', 'afterRun', 'tapToStart']); if (F) F.goMenu(); }
  function saveAndQuit() {
    var why = cantSave();
    if (why) return toast('No se puede guardar ' + why + '.', '#ff6f7d');
    var pl = M.G.player, sv = saveObj();
    setRS(false, snapshot(false));
    setRS(true, null);
    // Se sale con todo a 0 para que esta salida no pague nada (ni cuente como partida): el premio va al final
    var runs0 = sv && sv.stats ? sv.stats.runs : null, used0 = sv && sv.pused ? sv.pused[pl.startDex] : undefined;
    quitting = true; run = null;
    pl.kills = 0; pl.bosses = 0; pl.coins = 0;
    M.G.debugTime(0);
    M.G.quit();
    endless.on = false;
    if (sv && sv.stats && runs0 != null) sv.stats.runs = runs0;
    if (sv && sv.pused) { if (used0 === undefined) delete sv.pused[pl.startDex]; else sv.pused[pl.startDex] = used0; }
    commitSave();
    goMenu();
    if (M.G.state === 'ui') quitting = false;
    toast('Partida guardada. Sigue con «▶ Continuar» en Jugar.', '#5fe08a');
  }
  function applySnap(s) {
    var pl = M.G.player, B = window.PSLocal.game();
    var MV = find(['BY_ID', 'instance', 'levelUp']), EV = find(['LEVELS', 'stageAt', 'setLook']);
    // Forma (evolución, mega de forma, etc.)
    if (EV && (s.dex !== pl.dex || (s.form || 0) !== (pl.form || 0))) {
      EV.setLook(pl, s.form || s.dex);
      if (s.skin && pl.anim) pl.anim.skin = s.skin;
    }
    if (s.abilId && pl.setAbility) try { pl.setAbility(s.abilId); } catch (e) { /* nada */ }
    // Todo lo demás del Pokémon: nivel, experiencia, vida, estadísticas, objetos, bayas, esferas, evolución…
    Object.keys(s.P).forEach(function (k) { pl[k] = s.P[k]; });
    // Ataques con su nivel, mejoras y evolución; los grupos (vínculos/sinergias) como estaban
    var mv = s.moves.map(function (o) {
      var m = MV && MV.instance(o.id, 1);
      if (!m) return null;
      Object.assign(m, o);
      m.t = 0;
      return m;
    });
    pl.moves = mv.filter(Boolean);
    pl.slots = s.slots.map(function (g) { return g.map(function (i) { return mv[i]; }).filter(Boolean); }).filter(function (g) { return g.length; });
    pl.active = Math.max(0, Math.min(s.active || 0, pl.slots.length - 1));
    pl.banned = new Set(s.banned || []);
    if (s.bind) pl.bind = s.bind;
    if (s.epowers && s.epowers.length && B.Power) {
      s.epowers.forEach(function (e) { try { B.Power.give(pl, e.kind, e.type); } catch (x) { /* nada */ } });
      (pl.epowers || []).forEach(function (e) { var o = s.epowers.find(function (q) { return q.kind === e.kind; }); if (o) Object.assign(e, o, { on: false }); });
      if (pl.epowers && pl.epowers.length) pl.power = pl.epowers[0];
    }
    pl.t1 = 0; pl.t10 = 0; pl.candy = 0; pl.dead = false;
    if (!(pl.hp > 0)) pl.hp = 1;
    // El reloj de la partida: hordas, jefes y grietas siguen desde ese minuto
    M.G.debugTime(s.t);
    if (M.S && M.S.resume) M.S.resume(s.t);
    if (M.R && M.R.debugSkipTo) M.R.debugSkipTo(s.t);
  }
  function resumeRun() {
    var s = newestRS();
    if (!s || !modules() || M.G.state !== 'ui') return;
    var sv = saveObj();
    if (!sv) return;
    var keep = { partner: sv.partner, partnerShiny: sv.partnerShiny, mode: sv.mode, hadItem: !!(sv.pitem && s.startDex in sv.pitem), item: sv.pitem && sv.pitem[s.startDex] };
    sv.partner = s.startDex; sv.partnerShiny = s.startShiny;
    if (s.mode) sv.mode = s.mode;
    if (sv.pitem) delete sv.pitem[s.startDex];   // el objeto inicial ya va en la partida guardada: no gastar otro
    endless.armed = !!s.plus.endless;
    try {
      M.G.startRun();
    } finally {
      sv.partner = keep.partner; sv.partnerShiny = keep.partnerShiny; sv.mode = keep.mode;
      if (keep.hadItem) { sv.pitem = sv.pitem || {}; sv.pitem[s.startDex] = keep.item; }
    }
    if (M.G.state !== 'playing' || !M.G.player) return toast('No se pudo continuar la partida.', '#ff6f7d');
    try { applySnap(s); } catch (e) { console.error('[Plus] continuar', e); }
    pendingPlus = s.plus;
    setRS(s.auto, null);
    commitSave();
    lastT = 0; run = null;
    toast('Partida continuada · ' + fmtT(s.t) + ' · Nv. ' + (M.G.player.level || 1), '#5fe08a');
  }
  // Maestría: el juego no cuenta las partidas con el reloj movido; en una continuada se suma aquí, una sola vez
  var resumedMastery = safe('Continuar (maestría)', function () {
    var pl = M.G.player, sv = saveObj(), A = find(['addRun', 'addStats', 'runPoints']);
    if (!pl || !sv || !A) return;
    var t = M.G.time, rifts = pl.riftsWon || 0;
    A.addRun(sv, pl.startDex, pl.kills, t);
    A.addStats(sv, pl.startDex, { r: 1, s: t, k: pl.kills, a: 0, bt: t, ad: 0, l: rifts, e: 0, b: Math.max(0, (pl.bosses || 0) - rifts) });
    commitSave();
  });
  // Guardado automático al irse la app a segundo plano (se borra al volver si la partida sigue viva)
  document.addEventListener('visibilitychange', function () {
    try {
      if (!modules()) return;
      var alive = M.G.player && M.G.state !== 'ui' && M.G.state !== 'over';
      if (document.hidden) { if (alive && runId && !cantSave()) setRS(true, snapshot(true)); }
      else { var a = getRS(true); if (a && a.runId === runId && alive) setRS(true, null); }
    } catch (e) { /* nada */ }
  });
  var hookResumeUi = safe('Guardar y continuar (botones)', function () {
    var pause = $('#scr-pause .psp-pause');
    if (pause && !pause.querySelector('.psp-savequit')) {
      var b = el('button', 'btn psp-savequit', '💾 Guardar y salir');
      b.addEventListener('click', saveAndQuit);
      pause.insertBefore(b, pause.firstChild);
    }
    var play = $('.menu-list [data-go="play"]');
    if (!play) return;
    var s = M.G.state === 'ui' ? newestRS() : null, rb = play.querySelector('.psp-resume');
    if (s && !rb) {
      rb = el('span', 'psp-resume', '');
      rb.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); resumeRun(); }, true);
      play.appendChild(rb);
    }
    if (rb && !s) rb.remove();
    else if (rb) {
      var txt = '▶ Continuar ' + fmtT(s.t) + ' · Nv. ' + ((s.P && s.P.level) || 1);
      if (rb.textContent !== txt) rb.textContent = txt;
    }
  });

  // ─── Bucle ───
  var lastState = '', lastT = 0;
  var tick = safe('Bucle', function () {
    if (!modules()) return;
    hookEndless();
    hookUi();
    hookRewards();
    hookDex();
    hookGacha();
    hookUpg();
    hookResumeUi();
    hookEvoAll();
    var st = M.G.state, pl = M.G.player;
    if (st === 'ui') hookPartnerBase();
    // Partida nueva: solo al empezar de verdad (no al volver de subir de nivel, evolucionar o un evento,
    // que también pasan por otros estados y antes reiniciaban las bayas guardadas y el modo sin fin)
    if (st === 'playing' && (!run || M.G.time + 0.5 < lastT)) { startRun(); applyFov(); }
    if (st === 'playing') lastT = M.G.time;
    if (st === 'over' && lastState && lastState !== 'over' && lastState !== 'ui') {
      if (quitting) { quitting = false; run = null; endless.on = false; }   // «Guardar y salir»: no es el final
      else {
        if (run && run.resumed) resumedMastery();
        setRS(true, null);   // la partida acabó: el guardado automático ya no sirve
        endRun();
      }
    }
    lastState = st;
    var inRun = (st === 'playing' || st === 'paused') && !!pl;
    if (inRun && st === 'playing') { sampleRun(pl); tickEndless(); applyFov(); }
    cardPower(pl);
    hookPickups();
    if (pl) { autoBreak(pl); hookBerries(pl); eatStock(pl); useSpareHeal(pl); autoOrbs(pl); tickSprint(pl, inRun); drawSpare(inRun); drawEvo(pl, st === 'playing'); drawMeter(pl, st === 'playing'); drawMinimap(pl, st === 'playing'); drawGlow(pl, st === 'playing'); }
  });
  document.addEventListener('DOMContentLoaded', function () {
    var s = document.createElement('style');
    s.textContent = CSS;
    document.head.appendChild(s);
    setInterval(tick, 150);
  });
})();

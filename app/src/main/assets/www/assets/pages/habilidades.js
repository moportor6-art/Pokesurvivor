(function () {
  var q = document.getElementById('ab-q');
  if (!q) return;
  var plain = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var cards = Array.prototype.map.call(document.querySelectorAll('.ab'), function (el) { return { el: el, t: plain(el.textContent) }; });
  var secs = document.querySelectorAll('.abs'), n = document.getElementById('ab-n'), none = document.getElementById('ab-none');
  var run = function () {
    var v = plain(q.value.trim()), shown = 0;
    cards.forEach(function (c) {
      var ok = !v || c.t.indexOf(v) >= 0;
      c.el.hidden = !ok;
      if (ok) shown++;
      // Si se busca un Pokémon que va en la parte plegada, se despliega.
      c.el.querySelectorAll('details.mas').forEach(function (d) { d.open = !!v && ok && plain(d.textContent).indexOf(v) >= 0; });
    });
    Array.prototype.forEach.call(secs, function (s) { s.hidden = !s.querySelector('.ab:not([hidden])'); });
    n.textContent = v ? shown + ' / ' + cards.length : '';
    none.hidden = shown > 0;
  };
  q.addEventListener('input', run);
})();

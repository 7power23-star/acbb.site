/* ACBB site scripts: menus, home search, table filters, lightbox, citation copy. No dependencies. */
(function () {
  'use strict';
  var root = document.documentElement.getAttribute('data-root') || '';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };

  /* ---------- Mobile menu ---------- */
  var mBtn = $('#mobile-menu-btn'), mMenu = $('#mobile-menu');
  if (mBtn && mMenu) {
    mBtn.addEventListener('click', function () {
      var hidden = mMenu.classList.toggle('hidden');
      $('[data-icon-open]', mBtn).classList.toggle('hidden', !hidden);
      $('[data-icon-close]', mBtn).classList.toggle('hidden', hidden);
      mBtn.setAttribute('aria-expanded', String(!hidden));
    });
    $$('a', mMenu).forEach(function (a) {
      a.addEventListener('click', function () { mMenu.classList.add('hidden'); mBtn.setAttribute('aria-expanded', 'false'); $('[data-icon-open]', mBtn).classList.remove('hidden'); $('[data-icon-close]', mBtn).classList.add('hidden'); });
    });
  }

  /* ---------- Families dropdown ---------- */
  $$('[data-dropdown]').forEach(function (dd) {
    var btn = $('[data-dropdown-btn]', dd), panel = $('[data-dropdown-panel]', dd);
    function close() { panel.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = panel.classList.toggle('hidden') === false;
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  });

  /* ---------- Table filter (family pages + complete checklist) ---------- */
  var fInput = $('[data-filter-input]');
  if (fInput) {
    var scope = $(fInput.getAttribute('data-filter-target')) || document;
    var rows = $$('tbody tr[data-search]', scope);
    var counter = $('[data-filter-count]');
    var emptyMsg = $('[data-filter-empty]');
    var sections = $$('[data-family-section]');
    var total = rows.length;
    var runFilter = function () {
      var q = norm(fInput.value.trim());
      var tokens = q ? q.split(/\s+/) : [];
      var shown = 0;
      rows.forEach(function (tr) {
        var hay = norm(tr.getAttribute('data-search'));
        var ok = tokens.every(function (t) { return hay.indexOf(t) !== -1; });
        tr.classList.toggle('hidden', !ok);
        if (ok) shown++;
      });
      sections.forEach(function (sec) {
        var vis = $$('tbody tr[data-search]:not(.hidden)', sec).length;
        var c = $('[data-section-count]', sec);
        if (c) c.textContent = vis;
        sec.classList.toggle('hidden', vis === 0);
      });
      if (counter) counter.textContent = 'Showing ' + shown + ' of ' + total + ' species';
      if (emptyMsg) emptyMsg.classList.toggle('hidden', shown !== 0);
    };
    fInput.addEventListener('input', runFilter);
    var param = fInput.getAttribute('data-filter-query-param');
    if (param) {
      var m = new RegExp('[?&]' + param + '=([^&]*)').exec(location.search);
      if (m) { fInput.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); runFilter(); }
    }
  }

  /* ---------- Home page search ---------- */
  var sInput = $('#global-search');
  if (sInput && window.ACBB_SEARCH) {
    var results = $('#search-results'), clearBtn = $('#clear-search-btn'), active = -1, current = [];
    var FAMS = window.ACBB_FAMILIES || {};
    var famBadge = function (k) { return FAMS[k] ? FAMS[k][0] : k; };

    var search = function (q) {
      var tokens = norm(q).split(/\s+/).filter(Boolean);
      if (!tokens.length) return { famHits: [], list: [], total: 0 };
      var famHits = Object.keys(FAMS).filter(function (k) {
        var n = norm(FAMS[k][0] + ' ' + FAMS[k][1]);
        return tokens.every(function (t) { return n.indexOf(t) !== -1; });
      });
      var scored = [];
      window.ACBB_SEARCH.forEach(function (e) {
        var sci = norm(e[0]), common = norm(e[2]), hay = sci + ' ' + norm(e[1]) + ' ' + common + ' ' + norm(famBadge(e[3]));
        if (!tokens.every(function (t) { return hay.indexOf(t) !== -1; })) return;
        var s = 3;
        var full = norm(q).trim();
        if (common === full || sci === full) s = 0;
        else if (common.indexOf(full) === 0 || sci.indexOf(full) === 0) s = 1;
        else if (tokens.every(function (t) { return (' ' + common + ' ' + sci).indexOf(' ' + t) !== -1; })) s = 2;
        scored.push([s, e]);
      });
      scored.sort(function (a, b) { return a[0] - b[0]; });
      return { famHits: famHits, list: scored.map(function (x) { return x[1]; }), total: scored.length };
    };

    var itemHtml = function (e, i) {
      return '<a role="option" id="sr-' + i + '" data-idx="' + i + '" href="' + root + esc(e[4]) + '" class="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 first:border-t-0 hover:bg-emerald-50 aria-selected:bg-emerald-50" aria-selected="false">' +
        '<span class="min-w-0"><span class="block text-sm font-semibold text-slate-900 truncate">' + esc(e[2]) + '</span>' +
        '<span class="block text-xs text-slate-500 truncate"><em class="italic">' + esc(e[0]) + '</em> ' + esc(e[1]) + '</span></span>' +
        '<span class="flex items-center gap-2 shrink-0">' + (e[5] ? '<span class="text-[10px] font-bold uppercase tracking-wide text-[#2D6A4F]">Species page</span>' : '') +
        '<span class="text-[11px] font-bold text-[#1B4332] bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">' + esc(famBadge(e[3])) + '</span></span></a>';
    };

    var render = function () {
      var q = sInput.value.trim();
      clearBtn.classList.toggle('hidden', !q);
      if (!q) { results.classList.add('hidden'); sInput.setAttribute('aria-expanded', 'false'); current = []; return; }
      var r = search(q), html = '';
      r.famHits.forEach(function (k) {
        html += '<a href="' + root + 'Families/' + k + '.html" class="flex items-center justify-between gap-3 px-4 py-3 bg-[#ECFDF5] border-b border-emerald-100 hover:bg-[#D8F3DC]">' +
          '<span class="text-sm font-bold text-[#1B4332]">Open family: ' + esc(FAMS[k][0]) + ' <span class="font-medium text-slate-500">(' + esc(FAMS[k][1]) + ')</span></span>' +
          '<span class="text-xs font-bold text-[#1B4332]">' + FAMS[k][2] + ' species &rarr;</span></a>';
      });
      current = r.list.slice(0, 8);
      if (!current.length && !r.famHits.length) {
        html += '<div class="px-4 py-6 text-center text-sm text-slate-500">No butterfly species matched &ldquo;' + esc(q) + '&rdquo;.</div>';
      } else {
        html += current.map(itemHtml).join('');
        html += '<a href="' + root + 'complete-checklist.html?q=' + encodeURIComponent(q) + '" class="block px-4 py-3 text-center text-xs font-bold text-[#1B4332] bg-slate-50 border-t border-slate-200 hover:bg-emerald-50">' +
          (r.total > current.length ? 'See all ' + r.total + ' matches in the complete checklist' : 'View in the complete checklist') + ' &rarr;</a>';
      }
      results.innerHTML = html;
      results.classList.remove('hidden');
      sInput.setAttribute('aria-expanded', 'true');
      active = -1;
    };

    var setActive = function (i) {
      var opts = $$('[role=option]', results);
      if (!opts.length) return;
      active = (i + opts.length) % opts.length;
      opts.forEach(function (o, n) { o.setAttribute('aria-selected', String(n === active)); });
      opts[active].scrollIntoView({ block: 'nearest' });
      sInput.setAttribute('aria-activedescendant', opts[active].id);
    };

    sInput.addEventListener('input', render);
    sInput.addEventListener('focus', function () { if (sInput.value.trim()) render(); });
    sInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); $$('[role=option]', results)[active].click(); }
      else if (e.key === 'Escape') { results.classList.add('hidden'); sInput.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('click', function (e) {
      if (!results.contains(e.target) && e.target !== sInput) { results.classList.add('hidden'); sInput.setAttribute('aria-expanded', 'false'); }
    });
    clearBtn.addEventListener('click', function () { sInput.value = ''; render(); sInput.focus(); });
    $$('[data-quick]').forEach(function (b) {
      b.addEventListener('click', function () { sInput.value = b.getAttribute('data-quick'); render(); sInput.focus(); });
    });
  }

  /* ---------- Featured gallery family filter (home) ---------- */
  var pills = $$('[data-fam-filter]');
  if (pills.length) {
    var cards = $$('#species-grid [data-fam]'), counter2 = $('#results-counter');
    var ON = ['bg-[#1B4332]', 'text-white', 'shadow-sm'], OFF = ['bg-[#FAFAF9]', 'text-slate-700', 'border', 'border-slate-200', 'hover:bg-emerald-50', 'hover:text-[#1B4332]'];
    pills.forEach(function (p) {
      p.addEventListener('click', function () {
        var f = p.getAttribute('data-fam-filter'), shown = 0;
        pills.forEach(function (x) {
          var on = x === p;
          ON.forEach(function (c) { x.classList.toggle(c, on); });
          OFF.forEach(function (c) { x.classList.toggle(c, !on); });
          x.setAttribute('aria-pressed', String(on));
        });
        cards.forEach(function (c) {
          var ok = f === 'All' || c.getAttribute('data-fam') === f;
          c.classList.toggle('hidden', !ok);
          if (ok) shown++;
        });
        counter2.textContent = 'Showing ' + shown + ' of ' + cards.length + ' species';
      });
    });
  }

  /* ---------- Copy citation ---------- */
  var copyBtn = $('#copy-citation-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = $('#citation-box').textContent.replace(/\s+/g, ' ').trim();
      var done = function () {
        var t = $('#copy-btn-text'); t.textContent = 'Copied!';
        setTimeout(function () { t.textContent = 'Copy Citation'; }, 2000);
      };
      var fallback = function () {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { /* ignore */ }
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    });
  }

  /* ---------- Distribution map fallback ---------- */
  $$('img[data-map-img]').forEach(function (img) {
    img.addEventListener('error', function () {
      var fig = img.closest('figure');
      if (!fig) return;
      fig.innerHTML = '<div class="w-44 sm:w-52 aspect-[400/559] rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-center text-xs text-slate-400 px-3">Distribution map not available yet</div>';
    });
  });

  /* ---------- Lightbox (photographs + maps) ---------- */
  var items = $$('[data-lightbox]');
  if (items.length) {
    var idx = 0, box = null, imgEl, capEl, cntEl, lastFocus = null;
    var build = function () {
      box = document.createElement('div');
      box.className = 'hidden fixed inset-0 z-[60] bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Image viewer');
      box.innerHTML =
        '<button type="button" data-lb-close aria-label="Close viewer" class="absolute top-4 right-4 p-2.5 rounded-full bg-white text-slate-700 hover:bg-slate-100 shadow">' +
        '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg></button>' +
        '<button type="button" data-lb-prev aria-label="Previous image" class="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 text-slate-700 hover:bg-white shadow">' +
        '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg></button>' +
        '<button type="button" data-lb-next aria-label="Next image" class="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 text-slate-700 hover:bg-white shadow">' +
        '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg></button>' +
        '<img alt="" class="max-h-[78vh] max-w-full rounded-xl shadow-2xl bg-white object-contain">' +
        '<div class="mt-4 text-center text-sm text-white/90"><div data-lb-cap class="font-medium"></div><div data-lb-cnt class="text-xs text-white/60 mt-1"></div></div>';
      document.body.appendChild(box);
      imgEl = $('img', box); capEl = $('[data-lb-cap]', box); cntEl = $('[data-lb-cnt]', box);
      box.addEventListener('click', function (e) { if (e.target === box) close(); });
      $('[data-lb-close]', box).addEventListener('click', close);
      $('[data-lb-prev]', box).addEventListener('click', function () { show(idx - 1); });
      $('[data-lb-next]', box).addEventListener('click', function () { show(idx + 1); });
      var sx = null;
      box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
      box.addEventListener('touchend', function (e) {
        if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
        if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      });
    };
    var show = function (i) {
      idx = (i + items.length) % items.length;
      var it = items[idx];
      imgEl.src = it.getAttribute('data-full');
      imgEl.alt = it.getAttribute('data-caption') || '';
      capEl.textContent = it.getAttribute('data-caption') || '';
      cntEl.textContent = (idx + 1) + ' / ' + items.length;
      var multi = items.length > 1;
      $('[data-lb-prev]', box).classList.toggle('hidden', !multi);
      $('[data-lb-next]', box).classList.toggle('hidden', !multi);
    };
    var open = function (i) {
      if (!box) build();
      lastFocus = document.activeElement;
      show(i);
      box.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      $('[data-lb-close]', box).focus();
    };
    var close = function () {
      box.classList.add('hidden');
      document.body.style.overflow = '';
      imgEl.removeAttribute('src');
      if (lastFocus) lastFocus.focus();
    };
    items.forEach(function (it, i) { it.addEventListener('click', function () { open(i); }); });
    document.addEventListener('keydown', function (e) {
      if (!box || box.classList.contains('hidden')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
    });
  }
})();

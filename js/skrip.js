/* Skrip Pengacara Majlis — pemapar minimalis.
   Sumber data: data/skrip.json -> dijana ke data/skrip.js oleh scripts/bina-data.mjs
   Fail ini tidak perlu diubah untuk mengemas kini teks. */
(function () {
  'use strict';

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  var data = window.SKRIP;
  var utama = document.getElementById('utama');

  if (!data || !Array.isArray(data.segmen) || !data.segmen.length) {
    utama.innerHTML = '<p class="ralat">Data skrip tidak dapat dimuatkan. Pastikan <code>data/skrip.js</code> wujud. Jalankan <code>start.bat</code> atau <code>node scripts/bina-data.mjs</code> untuk menjana semula fail itu daripada <code>data/skrip.json</code>.</p>';
    return;
  }

  var $ = function (sel) { return document.querySelector(sel); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function inline(s) {
    return esc(s)
      .replace(/\r?\n/g, '<br>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function stripBold(s) {
    s = String(s == null ? '' : s).trim();
    return (s.slice(0, 2) === '**' && s.slice(-2) === '**') ? s.slice(2, -2).trim() : s;
  }

  var MC_KELAS = { MC1: 'mc1', MC2: 'mc2', 'MC1+MC2': 'mc12' };

  function mcTag(mc) {
    if (!mc || mc === 'NEUTRAL') return '';
    return '<span class="mc ' + (MC_KELAS[mc] || '') + '">' + esc(mc) + '</span>';
  }

  function blokHTML(b, owner, si, bi) {
    var t = b.t || 'p';
    var mc = b.mc && b.mc !== 'NEUTRAL' ? b.mc : '';
    var mcBadge = (mc && mc !== owner) ? mcTag(mc) : '';

    /* Laluan stabil untuk fungsi sunting/simpan (js/edit.js). */
    function ed(sisa) {
      return ' data-edit="segmen.' + si + '.blok.' + bi + (sisa ? '.' + sisa : '') + '"';
    }

    switch (t) {
      case 'h4':
        return '<h3 class="sub"' + ed('text') + '>' + inline(b.text) + '</h3>';

      case 'speech': {
        var gunaParas = Array.isArray(b.paras);
        var paras = b.paras || (b.text ? [b.text] : []);
        return '<div class="ucapan' + (mc === 'MC2' ? ' ucapan-mc2' : '') + '">' + mcBadge +
          paras.map(function (p, k) {
            if (p && typeof p === 'object' && Array.isArray(p.pantun)) {
              return '<div class="pantun">' + p.pantun.map(function (baris, m) {
                return '<p' + ed('paras.' + k + '.pantun.' + m) + '>' + inline(baris) + '</p>';
              }).join('') + '</div>';
            }
            return '<p' + ed(gunaParas ? 'paras.' + k : 'text') + '>' + inline(p) + '</p>';
          }).join('') +
          '</div>';
      }

      case 'stage':
        return '<aside class="arahan"' + ed('text') + '>' + inline(stripBold(b.text)) + '</aside>';

      case 'slide':
        return '<p class="slaid-cue"' + ed('text') + '>' + inline(stripBold(b.text)) + '</p>';

      case 'cue':
        return '<p class="cue"' + ed('text') + '>' + inline(stripBold(b.text)) + '</p>';

      case 'p': {
        var teks = String(b.text || '').trim();
        var perlu = /^`?\[[^\]]*(SAHKAN|CADANGAN|PENYAMPAI)[^\]]*\]`?$/.test(teks);
        if (perlu) {
          return '<p class="pending"' + ed('text') + '>' +
            esc(teks.replace(/^`|`$/g, '')) + '</p>';
        }
        return '<p class="nota"' + ed('text') + '>' + inline(b.text) + '</p>';
      }

      case 'note':
        return '<aside class="nota-kotak"' + ed('text') + '>' + inline(stripBold(b.text)) + '</aside>';

      case 'handoffnote':
        return '<aside class="nota-kotak peralihan"' + ed('text') + '>' + inline(stripBold(b.text)) + '</aside>';

      case 'handoff':
        return '<div class="handoff">' +
          (b.label ? '<p class="label"' + ed('label') + '>' + inline(stripBold(b.label)) + '</p>' : '') +
          (b.paras || []).map(function (p, k) {
            return '<p' + ed('paras.' + k) + '>' + inline(p) + '</p>';
          }).join('') +
          '</div>';

      case 'list': {
        var tag = b.ordered ? 'ol' : 'ul';
        var mula = (b.ordered && b.start && Number(b.start) !== 1) ? ' start="' + Number(b.start) + '"' : '';
        var item = (b.items || []).map(function (x, k) {
          return '<li' + ed('items.' + k) + '>' + inline(x) + '</li>';
        }).join('');
        return '<' + tag + mula + ' class="senarai-blok">' + item + '</' + tag + '>';
      }

      case 'table': {
        var kepala = (b.header || []).map(function (h, k) {
          return '<th' + ed('header.' + k) + '>' + inline(h) + '</th>';
        }).join('');
        var baris = (b.rows || []).map(function (r, ri) {
          var sel = Array.isArray(r) ? r : [r];
          return '<tr>' + sel.map(function (c, ci) {
            return '<td' + ed('rows.' + ri + '.' + ci) + '>' + inline(c) + '</td>';
          }).join('') + '</tr>';
        }).join('');
        return '<div class="jadual"><table>' +
          (kepala ? '<thead><tr>' + kepala + '</tr></thead>' : '') +
          '<tbody>' + baris + '</tbody></table></div>';
      }

      case 'quote': {
        var gunaParasQ = Array.isArray(b.paras);
        return '<blockquote>' + (b.paras || [b.text]).map(function (p, k) {
          return '<p' + ed(gunaParasQ ? 'paras.' + k : 'text') + '>' + inline(p) + '</p>';
        }).join('') + '</blockquote>';
      }

      case 'label':
        return '<p class="label-blok"' + ed('text') + '>' + inline(b.text) + '</p>';

      case 'end':
        return '<p class="tamat"' + ed('text') + '>' + inline(stripBold(b.text)) + '</p>';

      default:
        return '<p class="nota"' + ed('text') + '>' + inline(b.text || '') + '</p>';
    }
  }

  /* ---------- bina paparan ---------- */
  var nav = document.getElementById('senarai');
  var sections = [];
  var navItems = [];

  function namaNo(seg) {
    return seg.no === 'Pra' ? 'Pra-majlis' : 'Item ' + seg.no;
  }

  data.segmen.forEach(function (seg, i) {
    var a = document.createElement('a');
    a.className = 'nav-item';
    a.href = '#' + seg.id;
    a.title = seg.tajuk;
    a.innerHTML = '<span class="badge">' + esc(seg.no) + '</span>' +
      '<span class="nav-teks"><span class="nav-tajuk">' + esc(seg.tajuk) + '</span>' +
      '<span class="nav-masa">' + esc(seg.masa12) + ' · ' + esc(seg.mc) + '</span></span>';
    a.addEventListener('click', function (e) {
      e.preventDefault();
      pergi(i);
    });
    a._hayat = (seg.tajuk + ' ' + seg.masa12 + ' ' + seg.mc + ' ' + seg.slaid + ' ' +
      JSON.stringify(seg.blok)).toLowerCase();
    nav.appendChild(a);
    navItems.push(a);

    var s = document.createElement('section');
    s.className = 'segmen';
    s.id = seg.id;
    s.innerHTML =
      '<header class="seg-kepala">' +
        '<div class="seg-atas"><span class="seg-no">' + esc(namaNo(seg)) + '</span>' + mcTag(seg.mc) + '</div>' +
        '<h2 data-edit="segmen.' + i + '.tajuk">' + esc(seg.tajuk) + '</h2>' +
        '<div class="cip">' +
          (seg.masa12 ? '<span class="cip-item waktu" data-edit="segmen.' + i + '.masa12">' + esc(seg.masa12) + '</span>' : '') +
          (seg.durasi ? '<span class="cip-item" data-edit="segmen.' + i + '.durasi">' + inline(seg.durasi) + '</span>' : '') +
          (seg.slaid ? '<span class="cip-item slaid" data-edit="segmen.' + i + '.slaid">' + esc(seg.slaid) + '</span>' : '') +
        '</div>' +
      '</header>' +
      '<div class="isi">' + seg.blok.map(function (b, bi) { return blokHTML(b, seg.mc, i, bi); }).join('') + '</div>';

    utama.appendChild(s);
    sections.push(s);
  });

  var aktif = -1;
  var kunciSpy = 0;

  function tandaAktif(i) {
    if (i === aktif || !navItems[i]) return;
    if (navItems[aktif]) navItems[aktif].classList.remove('aktif');
    aktif = i;
    var el = navItems[i];
    el.classList.add('aktif');
    /* Gulung senarai sisi sahaja — jangan gulung halaman. */
    if (window.innerWidth > 900) {
      var r = el.getBoundingClientRect();
      var n = nav.getBoundingClientRect();
      if (r.top < n.top) nav.scrollTop += r.top - n.top - 4;
      else if (r.bottom > n.bottom) nav.scrollTop += r.bottom - n.bottom + 4;
    }
  }

  function lompatKe(i, licin) {
    var el = sections[i];
    if (licin) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      var y = el.getBoundingClientRect().top + window.pageYOffset - 84;
      window.scrollTo(0, Math.max(0, y));
    }
  }

  function pergi(i) {
    if (i < 0 || i >= sections.length) return;
    kunciSpy = Date.now() + 1500;
    var jauh = Math.abs(sections[i].getBoundingClientRect().top) > window.innerHeight * 1.5;
    lompatKe(i, !jauh);
    tandaAktif(i);
    history.replaceState(null, '', '#' + sections[i].id);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  /* ---------- scrollspy ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (Date.now() < kunciSpy) return;
      entries.forEach(function (en) {
        if (en.isIntersecting) tandaAktif(sections.indexOf(en.target));
      });
    }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------- carian ---------- */
  var cari = document.getElementById('cari');
  var kiraan = document.getElementById('kiraan');

  function tapis() {
    var q = (cari.value || '').trim().toLowerCase();
    var n = 0;
    navItems.forEach(function (a) {
      var padan = !q || a._hayat.indexOf(q) !== -1;
      a.classList.toggle('sorok', !padan);
      if (padan) n++;
    });
    kiraan.textContent = q ? n + '/' + navItems.length : '';
    if (!n) kiraan.textContent = '0/' + navItems.length;
  }

  cari.addEventListener('input', tapis);
  cari.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      var first = navItems.find(function (a) { return !a.classList.contains('sorok'); });
      if (first) pergi(navItems.indexOf(first));
    } else if (e.key === 'Escape') {
      cari.value = '';
      tapis();
    }
  });

  /* ---------- zoom teks ---------- */
  var ZOOM_ASAL = 100, ZOOM_MIN = 20, ZOOM_MAX = 800, ZOOM_LANGKAH = 10;
  var SAIZ_ASAS = 17;
  var zoom = ZOOM_ASAL;

  try {
    var simpanZoom = parseInt(localStorage.getItem('skrip-zoom'), 10);
    if (isFinite(simpanZoom) && simpanZoom >= ZOOM_MIN && simpanZoom <= ZOOM_MAX) {
      zoom = simpanZoom;
    } else {
      /* Migrasi daripada versi lama yang menyimpan saiz piksel (14–23px). */
      var saizLama = parseInt(localStorage.getItem('skrip-saiz'), 10);
      if (saizLama >= 14 && saizLama <= 80) {
        zoom = Math.round((saizLama / SAIZ_ASAS) * 100);
      }
    }
  } catch (err) { /* mod persendirian */ }

  var nilaiZoom = document.getElementById('zoom-nilai');

  function gunaZoom(n) {
    zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(n)));
    document.documentElement.style.setProperty('--saiz', (SAIZ_ASAS * zoom / 100) + 'px');
    if (nilaiZoom) {
      nilaiZoom.textContent = zoom + '%';
      nilaiZoom.title = 'Zoom ' + zoom + '% — klik untuk set semula 100%';
    }
    try { localStorage.setItem('skrip-zoom', String(zoom)); } catch (err) { /* abai */ }
  }

  var butangZoomKecil = document.getElementById('zoom-kecil');
  var butangZoomBesar = document.getElementById('zoom-besar');

  butangZoomKecil.addEventListener('click', function () { gunaZoom(zoom - ZOOM_LANGKAH); });
  butangZoomBesar.addEventListener('click', function () { gunaZoom(zoom + ZOOM_LANGKAH); });
  document.getElementById('zoom-nilai').addEventListener('click', function () { gunaZoom(ZOOM_ASAL); });

  /* Tekan dan tahan untuk melompat lebih jauh dengan pantas. */
  function pegangZoom(butang, arah) {
    var tunda = 0, ulang = 0;

    function mula() {
      tunda = window.setTimeout(function () {
        ulang = window.setInterval(function () { gunaZoom(zoom + arah * ZOOM_LANGKAH); }, 55);
      }, 420);
    }

    function tamat() {
      window.clearTimeout(tunda);
      window.clearInterval(ulang);
    }

    butang.addEventListener('pointerdown', function (e) {
      if (e.button != null && e.button !== 0) return;
      mula();
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      butang.addEventListener(ev, tamat);
    });
    butang.addEventListener('blur', tamat);
  }

  pegangZoom(butangZoomKecil, -1);
  pegangZoom(butangZoomBesar, 1);
  document.getElementById('cetak').addEventListener('click', function () { window.print(); });

  /* ---------- paparan bersih ---------- */
  var butangBersih = document.getElementById('bersih');

  function gunaBersih(hidup, simpan) {
    document.body.classList.toggle('mod-bersih', !!hidup);
    if (butangBersih) butangBersih.setAttribute('aria-pressed', hidup ? 'true' : 'false');
    if (simpan) {
      try { localStorage.setItem('skrip-bersih', hidup ? '1' : '0'); } catch (err) { /* abai */ }
    }
  }

  var bersihAwal = false;
  try { bersihAwal = localStorage.getItem('skrip-bersih') === '1'; } catch (err) { /* abai */ }
  gunaBersih(bersihAwal, false);

  if (butangBersih) {
    butangBersih.addEventListener('click', function () {
      gunaBersih(!document.body.classList.contains('mod-bersih'), true);
    });
  }

  /* ---------- papan kekunci ---------- */
  document.addEventListener('keydown', function (e) {
    var sasaran = e.target;
    if (sasaran && (sasaran.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(sasaran.tagName))) return;
    if (e.key === 'Escape' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (document.body.classList.contains('mod-bersih') && !document.body.classList.contains('mod-edit')) {
        gunaBersih(false, true);
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); pergi(aktif + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); pergi(aktif - 1); }
  });

  /* ---------- tajuk & maklumat ---------- */
  var m = data.meta || {};
  var h1 = document.getElementById('tajuk-majlis');
  h1.setAttribute('data-edit', 'meta.tajuk');
  h1.textContent = m.tajuk || 'Skrip Pengacara';
  if (m.majlis) {
    document.title = (m.tajuk || 'Skrip Pengacara') + ' — ' + m.majlis;
  }

  var kecilEl = document.getElementById('tajuk-kecil');
  var kecilBahagian = [
    ['institusi', m.institusi],
    ['tarikh', m.tarikh],
    ['tempat', m.tempat]
  ].filter(function (x) { return x[1]; });

  if (kecilBahagian.length) {
    kecilEl.innerHTML = kecilBahagian.map(function (x) {
      return '<span data-edit="meta.' + x[0] + '">' + esc(x[1]) + '</span>';
    }).join('<span class="pemisah" aria-hidden="true"> · </span>');
  }

  var jumlahBlok = data.segmen.reduce(function (n, s) { return n + s.blok.length; }, 0);
  document.getElementById('info-data').textContent =
    (m.majlis ? m.majlis + ' · ' : '') +
    data.segmen.length + ' segmen · ' + jumlahBlok + ' blok · versi ' + (m.versi || '1.0.0');

  gunaZoom(zoom);

  /* ---------- pautan mendalam ---------- */
  function ikutHash(sertaMerta) {
    var id = decodeURIComponent((location.hash || '').replace(/^#/, ''));
    if (!id) { tandaAktif(0); return; }
    var i = sections.findIndex(function (s) { return s.id === id; });
    if (i >= 0) {
      kunciSpy = Date.now() + 1500;
      if (sertaMerta === false) {
        lompatKe(i, true);
      } else {
        lompatKe(i, false);
      }
      tandaAktif(i);
    } else {
      tandaAktif(0);
    }
  }

  window.addEventListener('hashchange', function () { ikutHash(false); });
  ikutHash();
  window.addEventListener('load', function () {
    if (location.hash) ikutHash();
  });

  /* ---------- API kecil untuk js/edit.js ---------- */
  window.SKRIP_APP = {
    data: data,
    sections: sections,
    navItems: navItems
  };
})();

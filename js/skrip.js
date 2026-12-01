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

  function blokHTML(b, owner) {
    var t = b.t || 'p';
    var mc = b.mc && b.mc !== 'NEUTRAL' ? b.mc : '';
    var mcBadge = (mc && mc !== owner) ? mcTag(mc) : '';

    switch (t) {
      case 'h4':
        return '<h3 class="sub">' + inline(b.text) + '</h3>';

      case 'speech': {
        var paras = b.paras || (b.text ? [b.text] : []);
        return '<div class="ucapan' + (mc === 'MC2' ? ' ucapan-mc2' : '') + '">' + mcBadge +
          paras.map(function (p) {
            if (p && typeof p === 'object' && Array.isArray(p.pantun)) {
              return '<div class="pantun">' + p.pantun.map(function (baris) {
                return '<p>' + inline(baris) + '</p>';
              }).join('') + '</div>';
            }
            return '<p>' + inline(p) + '</p>';
          }).join('') +
          '</div>';
      }

      case 'stage':
        return '<aside class="arahan">' + inline(stripBold(b.text)) + '</aside>';

      case 'slide':
        return '<p class="slaid-cue">' + inline(stripBold(b.text)) + '</p>';

      case 'cue':
        return '<p class="cue">' + inline(stripBold(b.text)) + '</p>';

      case 'p': {
        var teks = String(b.text || '').trim();
        var perlu = /^`?\[[^\]]*(SAHKAN|CADANGAN|PENYAMPAI)[^\]]*\]`?$/.test(teks);
        if (perlu) {
          return '<p class="pending">' +
            esc(teks.replace(/^`|`$/g, '')) + '</p>';
        }
        return '<p class="nota">' + inline(b.text) + '</p>';
      }

      case 'note':
        return '<aside class="nota-kotak">' + inline(stripBold(b.text)) + '</aside>';

      case 'handoffnote':
        return '<aside class="nota-kotak peralihan">' + inline(stripBold(b.text)) + '</aside>';

      case 'handoff':
        return '<div class="handoff">' +
          (b.label ? '<p class="label">' + inline(stripBold(b.label)) + '</p>' : '') +
          (b.paras || []).map(function (p) { return '<p>' + inline(p) + '</p>'; }).join('') +
          '</div>';

      case 'list': {
        var tag = b.ordered ? 'ol' : 'ul';
        var mula = (b.ordered && b.start && Number(b.start) !== 1) ? ' start="' + Number(b.start) + '"' : '';
        var item = (b.items || []).map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('');
        return '<' + tag + mula + ' class="senarai-blok">' + item + '</' + tag + '>';
      }

      case 'table': {
        var kepala = (b.header || []).map(function (h) { return '<th>' + inline(h) + '</th>'; }).join('');
        var baris = (b.rows || []).map(function (r) {
          var sel = Array.isArray(r) ? r : [r];
          return '<tr>' + sel.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>';
        }).join('');
        return '<div class="jadual"><table>' +
          (kepala ? '<thead><tr>' + kepala + '</tr></thead>' : '') +
          '<tbody>' + baris + '</tbody></table></div>';
      }

      case 'quote':
        return '<blockquote>' + (b.paras || [b.text]).map(function (p) {
          return '<p>' + inline(p) + '</p>';
        }).join('') + '</blockquote>';

      case 'label':
        return '<p class="label-blok">' + inline(b.text) + '</p>';

      case 'end':
        return '<p class="tamat">' + inline(stripBold(b.text)) + '</p>';

      default:
        return '<p class="nota">' + inline(b.text || '') + '</p>';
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
        '<h2>' + esc(seg.tajuk) + '</h2>' +
        '<div class="cip">' +
          (seg.masa12 ? '<span class="cip-item waktu">' + esc(seg.masa12) + '</span>' : '') +
          (seg.durasi ? '<span class="cip-item">' + inline(seg.durasi) + '</span>' : '') +
          (seg.slaid ? '<span class="cip-item slaid">' + esc(seg.slaid) + '</span>' : '') +
        '</div>' +
      '</header>' +
      '<div class="isi">' + seg.blok.map(function (b) { return blokHTML(b, seg.mc); }).join('') + '</div>';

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

  /* ---------- saiz teks ---------- */
  var SAIZ_MIN = 14, SAIZ_MAX = 23, SAIZ_ASAL = 17;
  var saiz = SAIZ_ASAL;
  try {
    var simpan = parseInt(localStorage.getItem('skrip-saiz'), 10);
    if (simpan >= SAIZ_MIN && simpan <= SAIZ_MAX) saiz = simpan;
  } catch (err) { /* mod persendirian */ }

  function gunaSaiz(n) {
    saiz = Math.max(SAIZ_MIN, Math.min(SAIZ_MAX, n));
    document.documentElement.style.setProperty('--saiz', saiz + 'px');
    try { localStorage.setItem('skrip-saiz', String(saiz)); } catch (err) { /* abai */ }
  }

  document.getElementById('kecil').addEventListener('click', function () { gunaSaiz(saiz - 1); });
  document.getElementById('besar').addEventListener('click', function () { gunaSaiz(saiz + 1); });
  document.getElementById('cetak').addEventListener('click', function () { window.print(); });

  /* ---------- papan kekunci ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); pergi(aktif + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); pergi(aktif - 1); }
  });

  /* ---------- tajuk & maklumat ---------- */
  var m = data.meta || {};
  if (m.majlis) {
    document.getElementById('tajuk-majlis').textContent = m.tajuk || 'Skrip Pengacara';
    document.title = (m.tajuk || 'Skrip Pengacara') + ' — ' + m.majlis;
  }
  var kecil = [m.institusi, m.tarikh, m.tempat].filter(Boolean).join(' · ');
  document.getElementById('tajuk-kecil').textContent = kecil;

  var jumlahBlok = data.segmen.reduce(function (n, s) { return n + s.blok.length; }, 0);
  document.getElementById('info-data').textContent =
    (m.majlis ? m.majlis + ' · ' : '') +
    data.segmen.length + ' segmen · ' + jumlahBlok + ' blok · versi ' + (m.versi || '1.0.0');

  gunaSaiz(saiz);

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
})();

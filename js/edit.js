/* Skrip Pengacara Majlis — mod suntingan.
   Berfungsi sepenuhnya di pelayar, termasuk bila dihoskan sebagai GitHub Pages.

   - Klik ikon pensel untuk menyunting semua teks.
   - "Simpan" menyimpan suntingan dalam localStorage pelayar ini.
   - "Muat turun JSON" menghasilkan data/skrip.json yang telah dikemas kini,
     untuk menggantikan fail asal di dalam repo sebelum push.
*/
(function () {
  'use strict';

  var app = window.SKRIP_APP;
  if (!app || !app.sections || !app.sections.length) return;

  var data = app.data;
  var sections = app.sections;
  var navItems = app.navItems || [];
  var KUNCI = 'skrip-suntingan-v1';

  var btnEdit = document.getElementById('edit');
  var bar = document.getElementById('bar-edit');
  var btnSimpan = document.getElementById('edit-simpan');
  var btnMuatTurun = document.getElementById('edit-muat-turun');
  var btnSetSemula = document.getElementById('edit-set-semula');
  var btnSelesai = document.getElementById('edit-selesai');
  var statusEl = document.getElementById('edit-status');
  var toastEl = document.getElementById('toast');

  if (!bar || !btnEdit) return;

  var elemen = Array.prototype.slice.call(document.querySelectorAll('[data-edit]'));
  var peta = Object.create(null);
  var asas = Object.create(null);
  var editAktif = false;
  var kotor = false;
  var timerToast = 0;

  /* Kumpul laluan -> elemen dan simpan HTML asal daripada data/skrip.js. */
  elemen.forEach(function (el) {
    var laluan = el.getAttribute('data-edit');
    if (!laluan) return;
    peta[laluan] = el;
    asas[laluan] = bersihHTML(el.innerHTML);
  });

  /* ---------- utiliti ---------- */

  function status(teks) {
    if (statusEl) statusEl.textContent = teks || 'Mod suntingan';
  }

  function toast(teks) {
    if (!toastEl) return;
    toastEl.textContent = teks;
    toastEl.classList.add('tunjuk');
    window.clearTimeout(timerToast);
    timerToast = window.setTimeout(function () {
      toastEl.classList.remove('tunjuk');
    }, 3600);
  }

  /* Buang semua tag dan atribut yang tidak perlu (selamat untuk innerHTML). */
  function bersihHTML(html) {
    var tpl = document.createElement('template');
    tpl.innerHTML = String(html == null ? '' : html);

    var benarkan = {
      STRONG: true, B: true, EM: true, I: true,
      U: true, CODE: true, BR: true
    };
    var bahaya = {
      SCRIPT: true, STYLE: true, IFRAME: true, OBJECT: true,
      EMBED: true, LINK: true, META: true, FORM: true, INPUT: true
    };

    function jalan(ibu) {
      Array.prototype.slice.call(ibu.childNodes).forEach(function (n) {
        if (n.nodeType === 3) return;

        if (n.nodeType !== 1) {
          n.remove();
          return;
        }

        var tag = n.tagName;

        if (bahaya[tag]) {
          n.remove();
          return;
        }

        if (benarkan[tag]) {
          while (n.attributes.length) n.removeAttribute(n.attributes[0].name);
          jalan(n);
          return;
        }

        /* Tag lain: selamatkan isi, kekalkan pemisah baris, kemudian buang tag. */
        var blok = /^(DIV|P|LI|TR|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE)$/.test(tag);
        jalan(n);
        while (n.firstChild) ibu.insertBefore(n.firstChild, n);
        if (blok) ibu.insertBefore(document.createElement('br'), n);
        ibu.removeChild(n);
      });
    }

    jalan(tpl.content);
    return tpl.innerHTML;
  }

  /* Tukar HTML ringkas kembali kepada teks markdown yang difahami data/skrip.json. */
  function teksJSON(html) {
    var tpl = document.createElement('template');
    tpl.innerHTML = bersihHTML(html);

    function jalan(n) {
      var out = '';
      Array.prototype.forEach.call(n.childNodes, function (c) {
        if (c.nodeType === 3) {
          out += c.nodeValue;
          return;
        }
        if (c.nodeType !== 1) return;

        var tag = c.tagName;
        var dalam = jalan(c);

        if (tag === 'STRONG' || tag === 'B') out += '**' + dalam + '**';
        else if (tag === 'EM' || tag === 'I') out += '_' + dalam + '_';
        else if (tag === 'CODE') out += '`' + dalam + '`';
        else if (tag === 'BR') out += '\n';
        else out += dalam;
      });
      return out;
    }

    return jalan(tpl.content)
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function bacaSimpanan() {
    try {
      var obj = JSON.parse(localStorage.getItem(KUNCI) || 'null');
      if (obj && obj.edits && typeof obj.edits === 'object') return obj;
    } catch (err) { /* data rosak / mod persendirian */ }
    return { v: 1, edits: {} };
  }

  function adaSuntingan() {
    return document.body.classList.contains('ada-suntingan');
  }

  /* Selaraskan tajuk navigasi, carian dan tajuk dokumen dengan teks semasa. */
  function syncNav() {
    sections.forEach(function (s, i) {
      var h2 = s.querySelector('h2');
      var nav = navItems[i];
      if (!nav) return;

      if (h2) {
        var navTajuk = nav.querySelector('.nav-tajuk');
        if (navTajuk) navTajuk.textContent = (h2.textContent || '').trim();
      }

      var navMasa = nav.querySelector('.nav-masa');
      if (navMasa) {
        var cipMasa = s.querySelector('.cip-item.waktu');
        var mc = (data.segmen[i] && data.segmen[i].mc) || '';
        var masa = cipMasa ? (cipMasa.textContent || '').trim() : '';
        navMasa.textContent = [masa, mc].filter(Boolean).join(' · ');
      }

      nav._hayat = (
        (s.textContent || '') + ' ' +
        ((data.segmen[i] && data.segmen[i].mc) || '')
      ).toLowerCase();
    });

    var h1 = peta['meta.tajuk'];
    if (h1) {
      var tajuk = (h1.textContent || '').trim() || 'Skrip Pengacara';
      var majlis = (data.meta && data.meta.majlis) || '';
      document.title = tajuk + (majlis ? ' — ' + majlis : '');
    }
  }

  /* ---------- pulihkan suntingan tersimpan ---------- */
  var simpanan = bacaSimpanan();
  var adaAwal = Object.keys(simpanan.edits).length > 0;

  Object.keys(simpanan.edits).forEach(function (laluan) {
    var el = peta[laluan];
    if (el) el.innerHTML = bersihHTML(simpanan.edits[laluan]);
  });

  if (adaAwal) document.body.classList.add('ada-suntingan');
  syncNav();

  /* ---------- kumpul perubahan ---------- */
  function ambilDiff() {
    var edits = {};
    elemen.forEach(function (el) {
      var laluan = el.getAttribute('data-edit');
      if (!laluan || !(laluan in asas)) return;
      var html = bersihHTML(el.innerHTML);
      if (html !== asas[laluan]) edits[laluan] = html;
    });
    return edits;
  }

  /* ---------- simpan ---------- */
  function simpan() {
    var edits = ambilDiff();
    var jumlah = Object.keys(edits).length;

    try {
      if (jumlah) {
        localStorage.setItem(KUNCI, JSON.stringify({
          v: 1,
          updated: new Date().toISOString(),
          edits: edits
        }));
      } else {
        localStorage.removeItem(KUNCI);
      }
    } catch (err) {
      toast('Gagal menyimpan: storan pelayar penuh atau disekat.');
      return false;
    }

    kotor = false;
    document.body.classList.toggle('ada-suntingan', jumlah > 0);
    syncNav();

    status(jumlah ? 'Disimpan pada pelayar ini' : 'Tiada perubahan');
    if (jumlah) {
      toast('Disimpan pada pelayar ini. Muat turun JSON untuk terbit ke GitHub.');
    } else {
      toast('Tiada perubahan untuk disimpan.');
    }
    return true;
  }

  /* ---------- eksport data/skrip.json ---------- */
  function setLaluan(obj, laluan, nilai) {
    var bahagian = laluan.split('.');
    var semasa = obj;

    for (var i = 0; i < bahagian.length - 1; i++) {
      var kunci = /^\d+$/.test(bahagian[i]) ? Number(bahagian[i]) : bahagian[i];
      if (semasa[kunci] == null) semasa[kunci] = {};
      semasa = semasa[kunci];
    }

    var akhir = bahagian[bahagian.length - 1];
    semasa[/^\d+$/.test(akhir) ? Number(akhir) : akhir] = nilai;
  }

  function binaData() {
    var klon = JSON.parse(JSON.stringify(data));
    var edits = ambilDiff();

    Object.keys(edits).forEach(function (laluan) {
      setLaluan(klon, laluan, teksJSON(edits[laluan]));
    });

    return klon;
  }

  function muatTurun() {
    simpan();

    var json = JSON.stringify(binaData(), null, 2) + '\n';
    var blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');

    a.href = url;
    a.download = 'skrip.json';
    document.body.appendChild(a);
    a.click();
    a.remove();

    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('skrip.json dimuat turun. Ganti data/skrip.json, kemudian push ke GitHub.');
  }

  /* ---------- set semula ---------- */
  function setSemula() {
    if (!window.confirm('Buang semua suntingan yang disimpan pada pelayar ini?')) return;

    try { localStorage.removeItem(KUNCI); } catch (err) { /* abai */ }

    Object.keys(asas).forEach(function (laluan) {
      var el = peta[laluan];
      if (el) el.innerHTML = asas[laluan];
    });

    kotor = false;
    document.body.classList.remove('ada-suntingan');
    syncNav();
    status('Suntingan dibuang');
    toast('Semua suntingan tempatan telah dibuang.');
  }

  /* ---------- mod suntingan ---------- */
  function masukEdit() {
    editAktif = true;
    document.body.classList.add('mod-edit');
    btnEdit.classList.add('aktif');
    btnEdit.setAttribute('aria-pressed', 'true');
    btnEdit.setAttribute('aria-label', 'Selesai sunting dan simpan');
    btnEdit.title = 'Selesai sunting dan simpan';
    bar.hidden = false;

    elemen.forEach(function (el) {
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'true');
    });

    kotor = false;
    status(adaSuntingan() ? 'Suntingan tempatan dipulihkan' : 'Klik mana-mana teks untuk menyunting');
    toast('Mod suntingan aktif. Klik teks untuk mengubahnya.');
  }

  function keluarEdit() {
    editAktif = false;
    document.body.classList.remove('mod-edit');
    btnEdit.classList.remove('aktif');
    btnEdit.setAttribute('aria-pressed', 'false');
    btnEdit.setAttribute('aria-label', 'Sunting teks');
    btnEdit.title = 'Sunting teks';
    bar.hidden = true;

    elemen.forEach(function (el) {
      el.removeAttribute('contenteditable');
      el.removeAttribute('spellcheck');
    });

    status('');
  }

  function selesai() {
    if (!editAktif) return;

    if (!simpan()) {
      if (!window.confirm('Suntingan tidak dapat disimpan pada pelayar ini. Keluar tanpa simpan?')) {
        return;
      }
      kotor = false;
    }

    keluarEdit();
    toast('Mod suntingan ditutup.');
  }

  /* ---------- butang ---------- */
  btnEdit.addEventListener('click', function () {
    if (editAktif) selesai();
    else masukEdit();
  });

  btnSimpan.addEventListener('click', simpan);
  btnMuatTurun.addEventListener('click', muatTurun);
  btnSetSemula.addEventListener('click', setSemula);
  btnSelesai.addEventListener('click', selesai);

  /* ---------- jejak perubahan ---------- */
  document.addEventListener('input', function (e) {
    if (!editAktif) return;
    var el = e.target && e.target.closest ? e.target.closest('[data-edit]') : null;
    if (!el) return;
    kotor = true;
    status('Perubahan belum disimpan');
  });

  /* Tampal sebagai teks biasa sahaja. */
  document.addEventListener('paste', function (e) {
    if (!editAktif) return;
    var el = e.target && e.target.closest ? e.target.closest('[data-edit]') : null;
    if (!el) return;

    var teks = '';
    try {
      teks = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    } catch (err) { return; }

    e.preventDefault();

    try {
      if (!document.execCommand('insertText', false, teks)) throw new Error('fallback');
    } catch (err) {
      var sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      var r = sel.getRangeAt(0);
      r.deleteContents();
      var nod = document.createTextNode(teks);
      r.insertNode(nod);
      r.setStartAfter(nod);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }
  });

  /* ---------- papan kekunci ---------- */
  document.addEventListener('keydown', function (e) {
    if (!editAktif) return;

    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && /^s$/i.test(e.key)) {
      e.preventDefault();
      simpan();
      return;
    }

    if (e.key === 'Escape') {
      if (e.target && e.target.isContentEditable) {
        e.target.blur();
        return;
      }
      e.preventDefault();
      selesai();
    }
  });

  window.addEventListener('beforeunload', function (e) {
    if (!kotor) return;
    e.preventDefault();
    e.returnValue = '';
  });

  /* API untuk js/terbit.js — terbitkan suntingan terus ke GitHub. */
  window.SKRIP_SUNTING = {
    binaData: binaData,
    simpan: simpan,
    status: status,
    toast: toast
  };
})();

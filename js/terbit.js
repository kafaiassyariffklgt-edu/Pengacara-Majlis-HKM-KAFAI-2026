/* terbit.js — terbitkan suntingan skrip terus ke GitHub.
   Menggunakan API GitHub (Git Data) supaya data/skrip.json dan data/skrip.js
   dikemas kini dalam satu commit, tanpa perlu Git atau push.bat. */
(function () {
  'use strict';

  var app = window.SKRIP_APP;
  var api = window.SKRIP_SUNTING;
  var btn = document.getElementById('edit-terbit');

  if (!app || !api || !btn) return;

  var KUNCI = 'skrip-terbit-v1';
  var LALAI = {
    owner: 'kafaiassyariffklgt-edu',
    repo: 'Pengacara-Majlis-HKM-KAFAI-2026',
    branch: 'main',
    token: '',
    simpan: true
  };

  /* ---------- tetapan ---------- */
  function bacaTetapan() {
    var t = JSON.parse(JSON.stringify(LALAI));
    try {
      var s = JSON.parse(localStorage.getItem(KUNCI) || '{}');
      if (s.owner) t.owner = s.owner;
      if (s.repo) t.repo = s.repo;
      if (s.branch) t.branch = s.branch;
      if (s.token) t.token = s.token;
      if (s.simpan === false) { t.simpan = false; t.token = ''; }
    } catch (err) { /* abai */ }
    return t;
  }

  function simpanTetapan(t) {
    try {
      var s = { owner: t.owner, repo: t.repo, branch: t.branch, simpan: t.simpan };
      if (t.simpan) s.token = t.token;
      localStorage.setItem(KUNCI, JSON.stringify(s));
    } catch (err) { /* abai */ }
  }

  /* ---------- pembantu ---------- */
  function b64(teks) {
    var bait = new TextEncoder().encode(teks);
    var bin = '';
    var saiz = 0x8000;
    for (var i = 0; i < bait.length; i += saiz) {
      bin += String.fromCharCode.apply(null, bait.subarray(i, i + saiz));
    }
    return btoa(bin);
  }

  function capMasa() {
    try {
      return new Date().toLocaleString('ms-MY', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (err) {
      return new Date().toISOString();
    }
  }

  function adaPerubahan() {
    try {
      return JSON.stringify(api.binaData()) !== JSON.stringify(app.data);
    } catch (err) {
      return true;
    }
  }

  /* ---------- GitHub API ---------- */
  async function gh(url, token, pilihan) {
    var o = pilihan || {};
    var headers = {
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (o.body) headers['Content-Type'] = 'application/json';

    var res;
    try {
      res = await fetch(url, { method: o.method || 'GET', headers: headers, body: o.body });
    } catch (err) {
      throw new Error('Rangkaian gagal: ' + err.message);
    }

    var teks = await res.text();
    var badan = null;
    try { badan = teks ? JSON.parse(teks) : null; } catch (err) { /* bukan JSON */ }

    if (!res.ok) {
      var mesej = badan && badan.message ? badan.message : ('HTTP ' + res.status);
      if (res.status === 401) mesej += ' — token tidak sah atau sudah tamat.';
      if (res.status === 403) mesej += ' — pastikan token ada kebenaran Contents: Read and write.';
      if (res.status === 404) mesej += ' — semak pemilik, repo dan cawangan.';
      if (res.status === 409 || res.status === 422) mesej += ' — cuba lagi sebentar.';
      throw new Error(mesej);
    }
    return badan;
  }

  async function hantar(data, t, lapor) {
    var asas = 'https://api.github.com/repos/' + encodeURIComponent(t.owner) + '/' + encodeURIComponent(t.repo);
    var cawangan = t.branch || 'main';

    lapor('Membaca commit terkini…');
    var ruj = await gh(asas + '/git/ref/heads/' + encodeURIComponent(cawangan), t.token);
    var commitSha = ruj.object.sha;

    var commit = await gh(asas + '/git/commits/' + commitSha, t.token);
    var asasTree = commit.tree.sha;

    var teksJson = JSON.stringify(data, null, 2) + '\n';
    var teksJs = '/* DIJANA AUTOMATIK daripada data/skrip.json — jangan edit fail ini. */\n' +
      'window.SKRIP = ' + JSON.stringify(data, null, 2) + ';\n';

    lapor('Memuat naik data/skrip.json…');
    var blobJson = await gh(asas + '/git/blobs', t.token, {
      method: 'POST',
      body: JSON.stringify({ content: b64(teksJson), encoding: 'base64' })
    });

    lapor('Memuat naik data/skrip.js…');
    var blobJs = await gh(asas + '/git/blobs', t.token, {
      method: 'POST',
      body: JSON.stringify({ content: b64(teksJs), encoding: 'base64' })
    });

    lapor('Mencipta commit…');
    var tree = await gh(asas + '/git/trees', t.token, {
      method: 'POST',
      body: JSON.stringify({
        base_tree: asasTree,
        tree: [
          { path: 'data/skrip.json', mode: '100644', type: 'blob', sha: blobJson.sha },
          { path: 'data/skrip.js', mode: '100644', type: 'blob', sha: blobJs.sha }
        ]
      })
    });

    var commitBaru = await gh(asas + '/git/commits', t.token, {
      method: 'POST',
      body: JSON.stringify({
        message: 'Kemas kini skrip melalui editor (' + capMasa() + ')',
        tree: tree.sha,
        parents: [commitSha]
      })
    });

    lapor('Mengemas kini cawangan ' + cawangan + '…');
    await gh(asas + '/git/refs/heads/' + encodeURIComponent(cawangan), t.token, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commitBaru.sha, force: false })
    });

    return commitBaru.sha;
  }

  /* ---------- modal ---------- */
  function bukaModal() {
    var t = bacaTetapan();

    var latar = document.createElement('div');
    latar.className = 'terbit-latar';

    var modal = document.createElement('div');
    modal.className = 'terbit-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Terbit ke GitHub');

    var h = document.createElement('h2');
    h.textContent = 'Terbit ke GitHub';
    modal.appendChild(h);

    var nota = document.createElement('p');
    nota.innerHTML = 'Suntingan akan dihantar terus ke repositori dan laman GitHub Pages dikemas kini dalam ~1 minit. ' +
      'Token disimpan dalam pelayar ini sahaja (jika kotak di bawah ditanda) — gunakan token dengan kebenaran ' +
      '<strong>Contents: Read and write</strong>.';
    modal.appendChild(nota);

    var grid = document.createElement('div');
    grid.className = 'terbit-grid';

    var fOwner = medan('Pemilik (owner)', t.owner);
    var fRepo = medan('Repositori', t.repo);
    var fBranch = medan('Cawangan', t.branch || 'main');
    var fToken = medan('Token GitHub', t.token, 'password', 'ghp_… atau github_pat_…');
    fToken.classList.add('lebar');

    grid.appendChild(fOwner);
    grid.appendChild(fRepo);
    grid.appendChild(fBranch);
    grid.appendChild(fToken);
    modal.appendChild(grid);

    var semak = document.createElement('label');
    semak.className = 'terbit-semak';
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = t.simpan !== false;
    semak.appendChild(cb);
    semak.appendChild(document.createTextNode(' Ingat token dalam pelayar ini'));
    modal.appendChild(semak);

    var statusModal = document.createElement('p');
    statusModal.className = 'terbit-status';
    statusModal.setAttribute('aria-live', 'polite');
    modal.appendChild(statusModal);

    var aksi = document.createElement('div');
    aksi.className = 'terbit-aksi';

    var btnBatal = document.createElement('button');
    btnBatal.type = 'button';
    btnBatal.textContent = 'Batal';

    var btnHantar = document.createElement('button');
    btnHantar.type = 'button';
    btnHantar.className = 'utama';
    btnHantar.textContent = 'Terbit sekarang';

    aksi.appendChild(btnBatal);
    aksi.appendChild(btnHantar);
    modal.appendChild(aksi);

    latar.appendChild(modal);

    function setStatus(mesej, jenis, pautan) {
      statusModal.className = 'terbit-status' + (jenis ? ' ' + jenis : '');
      statusModal.textContent = mesej;
      if (pautan) {
        statusModal.appendChild(document.createTextNode(' '));
        var a = document.createElement('a');
        a.href = pautan;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = 'Buka laman';
        statusModal.appendChild(a);
      }
    }

    function tutup() {
      document.removeEventListener('keydown', esc);
      latar.remove();
    }

    function esc(e) {
      if (e.key === 'Escape') tutup();
    }

    btnBatal.addEventListener('click', tutup);
    latar.addEventListener('click', function (e) {
      if (e.target === latar) tutup();
    });
    document.addEventListener('keydown', esc);

    btnHantar.addEventListener('click', async function () {
      var nilai = {
        owner: fOwner._input.value.trim(),
        repo: fRepo._input.value.trim(),
        branch: fBranch._input.value.trim() || 'main',
        token: fToken._input.value.trim(),
        simpan: cb.checked
      };

      if (!nilai.owner || !nilai.repo || !nilai.token) {
        setStatus('Sila isi pemilik, repositori dan token.', 'ralat');
        return;
      }

      var data = api.binaData();
      if (JSON.stringify(data) === JSON.stringify(app.data)) {
        setStatus('Tiada perubahan untuk diterbitkan.', 'ralat');
        return;
      }

      btnHantar.disabled = true;
      btnHantar.textContent = 'Menerbitkan…';
      btn.disabled = true;

      try {
        var sha = await hantar(data, nilai, function (m) { setStatus(m); });
        simpanTetapan(nilai);

        api.simpan();
        api.status('Diterbitkan ke GitHub');
        api.toast('Berjaya diterbitkan! GitHub Pages dikemas kini dalam ~1 minit.');

        var laman = 'https://' + nilai.owner.toLowerCase() + '.github.io/' + nilai.repo + '/';
        setStatus('Berjaya! Commit ' + sha.slice(0, 7) + ' dihantar. Tunggu ~1 minit, kemudian muat semula laman.', 'ok', laman);
        btnHantar.textContent = 'Selesai';
      } catch (err) {
        setStatus('Gagal menerbitkan: ' + err.message, 'ralat');
        btnHantar.disabled = false;
        btnHantar.textContent = 'Cuba lagi';
        btn.disabled = false;
      }
    });

    document.body.appendChild(latar);
    fToken._input.focus();
  }

  function medan(label, nilai, jenis, placeholder) {
    var wrap = document.createElement('label');
    wrap.className = 'terbit-medan';

    var span = document.createElement('span');
    span.textContent = label;
    wrap.appendChild(span);

    var inp = document.createElement('input');
    inp.type = jenis || 'text';
    inp.value = nilai == null ? '' : nilai;
    if (placeholder) inp.placeholder = placeholder;
    wrap.appendChild(inp);
    wrap._input = inp;
    return wrap;
  }

  btn.addEventListener('click', function () {
    if (!adaPerubahan()) {
      api.toast('Tiada perubahan untuk diterbitkan.');
      return;
    }
    bukaModal();
  });
})();

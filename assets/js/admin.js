/* Admin CMS — passcode-gated. All editor UI lives only here, never in index.html.
   Images are converted to permanent base64 data URLs (FileReader) and stored directly
   in the project record via GMProjects.saveProjects — never blob:/object URLs, which
   are session-only and vanish on reload. Crop/zoom/rotate/position persist per image. */
(function () {
  var PASS_CODES = [103, 109, 50, 48, 50, 54];
  function checkPasscode(v) { return (v || '').trim().toLowerCase() === PASS_CODES.map(function (c) { return String.fromCharCode(c); }).join(''); }
  var LOCK_SESSION_KEY = 'gm-admin-session';
  var THEME_KEY = 'gm-theme';
  var STATUS_OPTIONS = ['Draft', 'In Progress', 'Live', 'Archived'];
  var state = { projects: GMProjects.loadProjects(), inquiries: GMProjects.loadInquiries(), editingId: null, tab: 'overview' };

  function touch(p) { p.updatedAt = Date.now(); }
  function persist(activityText) {
    GMProjects.saveProjects(state.projects);
    if (activityText) GMProjects.addActivity(activityText);
    render();
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeIcon(theme);
    document.getElementById('adminThemeToggle').addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      updateThemeIcon(next);
      if (state.tab === 'settings') renderSettings();
    });
  }
  function updateThemeIcon(theme) {
    document.getElementById('adminThemeToggle').innerHTML = theme === 'dark'
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }

  function initLock() {
    var overlay = document.getElementById('lockOverlay');
    var input = document.getElementById('lockInput');
    var error = document.getElementById('lockError');
    var submitBtn = document.getElementById('lockSubmit');
    var fails = 0, lockUntil = 0;

    function grantAccess() {
      try { sessionStorage.setItem(LOCK_SESSION_KEY, '1'); } catch (e) {}
      overlay.style.display = 'none';
      document.getElementById('adminShell').style.display = '';
    }
    try { if (sessionStorage.getItem(LOCK_SESSION_KEY) === '1') grantAccess(); } catch (e) {}

    function unlock() {
      if (Date.now() < lockUntil) return;
      if (checkPasscode(input.value)) {
        fails = 0;
        input.value = '';
        error.style.display = 'none';
        grantAccess();
      } else {
        fails++;
        if (fails >= 5) {
          lockUntil = Date.now() + 30000;
          input.disabled = true; submitBtn.disabled = true;
          error.textContent = 'Too many attempts. Try again in 30 seconds.';
          error.style.display = 'block';
          var iv = setInterval(function () {
            var left = Math.ceil((lockUntil - Date.now()) / 1000);
            if (left <= 0) {
              clearInterval(iv);
              input.disabled = false; submitBtn.disabled = false;
              error.style.display = 'none'; fails = 0;
            } else {
              error.textContent = 'Too many attempts. Try again in ' + left + 's.';
            }
          }, 1000);
        } else {
          error.textContent = 'Incorrect passcode. Try again.';
          error.style.display = 'block';
        }
      }
    }
    submitBtn.addEventListener('click', unlock);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') unlock(); });
    document.getElementById('lockCancel').addEventListener('click', function () { window.location.href = 'index.html'; });
  }

  function initTabs() {
    document.querySelectorAll('.admin-tab').forEach(function (btn) {
      btn.addEventListener('click', function () { state.tab = btn.getAttribute('data-tab'); render(); });
    });
    document.getElementById('exitDashboard').addEventListener('click', function () { window.location.href = 'index.html'; });
  }

  var ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  var MAX_IMAGE_BYTES = 4 * 1024 * 1024;

  function fileToDataUrl(file, cb) {
    if (!file) return;
    // accept="image/*" is a picker hint, not enforcement. SVG is excluded
    // deliberately: it is inert inside <img>, but becomes a live XSS vector
    // the moment anything renders it inline or via <object>.
    if (ALLOWED_IMAGE_TYPES.indexOf(file.type) === -1) {
      alert('Unsupported file type. Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      alert('That image is ' + (file.size / 1048576).toFixed(1) + 'MB. Please use one under 4MB —\nimages are stored in browser storage, which fills up fast.');
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () { alert('Could not read that file. Please try another image.'); };
    reader.onload = function () { cb(reader.result); };
    reader.readAsDataURL(file);
  }

  function render() {
    document.querySelectorAll('.admin-tab').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === state.tab); });
    document.querySelectorAll('.admin-section').forEach(function (s) { s.classList.toggle('active', s.id === 'tab-' + state.tab); });
    if (state.tab === 'overview') renderOverview();
    if (state.tab === 'projects') renderProjects();
    if (state.tab === 'technologies') renderTechnologies();
    if (state.tab === 'inquiries') renderInquiries();
    if (state.tab === 'settings') renderSettings();
  }

  function renderTechnologies() {
    var techs = GMProjects.loadTechs();
    var root = document.getElementById('techTable');
    root.innerHTML = '';
    techs.forEach(function (t, i) {
      var row = document.createElement('div');
      row.className = 'project-row';
      row.innerHTML =
        '<div class="project-row-top" style="grid-template-columns:160px 1fr auto">' +
          '<input class="field-input" style="margin:0" data-f="name" value="' + escapeAttr(t.name) + '">' +
          '<input class="field-input" style="margin:0" data-f="desc" value="' + escapeAttr(t.desc) + '">' +
          '<button type="button" class="btn btn-glass btn-sm" data-act="remove">Remove</button>' +
        '</div>';
      row.querySelector('[data-f="name"]').addEventListener('change', function (e) { t.name = e.target.value; GMProjects.saveTechs(techs); GMProjects.addActivity('Updated technology: ' + t.name); });
      row.querySelector('[data-f="desc"]').addEventListener('change', function (e) { t.desc = e.target.value; GMProjects.saveTechs(techs); });
      row.querySelector('[data-act="remove"]').addEventListener('click', function () {
        techs.splice(i, 1); GMProjects.saveTechs(techs); GMProjects.addActivity('Removed technology: ' + t.name); renderTechnologies();
      });
      root.appendChild(row);
    });
    document.getElementById('addTechBtn').onclick = function () {
      techs.push({ name: 'New Technology', desc: 'Description' });
      GMProjects.saveTechs(techs);
      GMProjects.addActivity('Added technology: New Technology');
      renderTechnologies();
    };
  }

  /* ---------- Overview: real, computed stats ---------- */
  function renderOverview() {
    var projects = state.projects;
    var total = projects.length;
    var byStatus = { Live: 0, Draft: 0, 'In Progress': 0, Archived: 0 };
    projects.forEach(function (p) { if (byStatus[p.status] !== undefined) byStatus[p.status]++; });
    var featuredCount = projects.filter(function (p) { return p.featured; }).length;
    var techSet = {};
    projects.forEach(function (p) { (p.technologies || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (t) { techSet[t.toLowerCase()] = true; }); });
    var techCount = Object.keys(techSet).length;
    var views = GMProjects.getPageViews();
    var totalInquiries = state.inquiries.length;
    var unread = state.inquiries.filter(function (q) { return !q.read; }).length;
    var lastUpdated = projects.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); })[0];
    var mostRecent = projects.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })[0];

    var cards = [
      { label: 'Total Projects', value: total },
      { label: 'Live Projects', value: byStatus.Live, color: '#16A34A' },
      { label: 'Draft Projects', value: byStatus.Draft },
      { label: 'In Progress', value: byStatus['In Progress'], color: '#F59E0B' },
      { label: 'Archived Projects', value: byStatus.Archived },
      { label: 'Featured Projects', value: featuredCount, color: 'var(--accent)' },
      { label: 'Technologies Used', value: techCount },
      { label: 'Portfolio Views', value: views },
      { label: 'Inquiries Received', value: totalInquiries },
      { label: 'Unread Inquiries', value: unread, color: unread ? '#F59E0B' : undefined },
      { label: 'Last Updated Project', value: lastUpdated ? lastUpdated.name : '—', small: true },
      { label: 'Most Recently Added', value: mostRecent ? mostRecent.name : '—', small: true }
    ];
    var root = document.getElementById('statCards');
    root.innerHTML = cards.map(function (c) {
      return '<div class="card stat-card"><p>' + c.label + '</p><p class="val" style="' + (c.small ? 'font-size:17px' : '') + (c.color ? ';color:' + c.color : '') + '">' + escapeHtml(String(c.value)) + '</p></div>';
    }).join('');

    var activity = GMProjects.loadActivity();
    var activityRoot = document.getElementById('activityList');
    if (!activity.length) {
      activityRoot.innerHTML = '<p class="activity-empty">No activity yet — changes you make will show up here.</p>';
    } else {
      activityRoot.innerHTML = activity.map(function (a) {
        return '<div class="activity-row"><span class="activity-dot"></span><div><p style="font-size:14px;margin:0;font-weight:500">' + escapeHtml(a.text) + '</p><p style="font-size:12px;color:var(--text2);margin:3px 0 0">' + GMProjects.timeAgo(a.time) + '</p></div></div>';
      }).join('');
    }
  }

  function statusColorStyle(status) { return 'color:' + GMProjects.statusColor(status); }

  function renderProjects() {
    var root = document.getElementById('projectsTable');
    root.innerHTML = '';
    var sorted = state.projects.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    sorted.forEach(function (p) {
      var row = document.createElement('div');
      row.className = 'project-row';
      var editing = state.editingId === p.id;
      row.innerHTML =
        '<div class="project-row-top">' +
          '<div><p style="font-weight:600;font-size:15px;margin:0">' + escapeHtml(p.name) + '</p>' +
          '<p style="font-size:12px;color:var(--text2);margin:4px 0 0">' + escapeHtml(p.liveUrl || 'Not published yet') + '</p></div>' +
          '<div class="project-row-badges">' +
            '<span class="tag" style="' + statusColorStyle(p.status) + '">' + p.status + '</span>' +
            (p.featured ? '<span class="tag" style="color:var(--accent)">Featured</span>' : '') +
            (p.visible === false ? '<span class="tag">Hidden</span>' : '') +
          '</div>' +
          '<div class="project-row-actions">' +
            '<button type="button" class="btn btn-glass btn-sm" data-act="edit">' + (editing ? 'Close' : 'Edit') + '</button>' +
            '<button type="button" class="btn btn-glass btn-sm" data-act="duplicate">Duplicate</button>' +
            (p.liveUrl ? '<button type="button" class="btn btn-glass btn-sm" data-act="copy">Copy link</button>' : '') +
            '<button type="button" class="btn btn-glass btn-sm" data-act="delete">Delete</button>' +
          '</div>' +
        '</div>';
      row.querySelector('[data-act="edit"]').addEventListener('click', function () { state.editingId = editing ? null : p.id; render(); });
      row.querySelector('[data-act="duplicate"]').addEventListener('click', function () {
        var copy = GMProjects.duplicateProject(p);
        state.projects.push(copy);
        persist('Duplicated project: ' + p.name);
      });
      row.querySelector('[data-act="delete"]').addEventListener('click', function () {
        if (!window.confirm('Delete this project? This cannot be undone.')) return;
        state.projects = state.projects.filter(function (x) { return x.id !== p.id; });
        if (state.editingId === p.id) state.editingId = null;
        persist('Deleted project: ' + p.name);
      });
      var copyBtn = row.querySelector('[data-act="copy"]');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        try { navigator.clipboard.writeText(p.liveUrl); } catch (e) {}
        copyBtn.textContent = 'Copied!';
        setTimeout(function () { copyBtn.textContent = 'Copy link'; }, 2000);
      });
      if (editing) row.appendChild(buildEditForm(p));
      root.appendChild(row);
    });
    document.getElementById('addProjectBtn').onclick = function () {
      var np = GMProjects.newProject();
      var maxOrder = state.projects.reduce(function (m, x) { return Math.max(m, x.order || 0); }, 0);
      np.order = maxOrder + 1;
      state.projects.push(np);
      state.editingId = np.id;
      persist('Added project: ' + np.name);
    };
  }

  function buildEditForm(p) {
    var wrap = document.createElement('div');
    wrap.className = 'project-edit';

    var col1 = document.createElement('div');
    col1.innerHTML =
      '<span class="field-label">Project name</span><input class="field-input" data-f="name" value="' + escapeAttr(p.name) + '">' +
      '<span class="field-label">Client name (optional)</span><input class="field-input" data-f="client" value="' + escapeAttr(p.client) + '">' +
      '<span class="field-label">Description</span><textarea class="field-input" data-f="description" rows="3">' + escapeHtml(p.description) + '</textarea>' +
      '<span class="field-label">Category</span><input class="field-input" data-f="category" value="' + escapeAttr(p.category) + '">' +
      '<span class="field-label">Technologies used (comma-separated)</span><input class="field-input" data-f="technologies" value="' + escapeAttr(p.technologies) + '">' +
      '<span class="field-label">Display order (lower shows first)</span><input class="field-input" type="number" data-f="order" value="' + p.order + '">';

    var col2 = document.createElement('div');
    var statusBtns = STATUS_OPTIONS.map(function (s) {
      return '<button type="button" class="status-btn' + (p.status === s ? ' active' : '') + '" data-status="' + s + '">' + s + '</button>';
    }).join('');
    col2.innerHTML =
      '<span class="field-label">Live URL</span><input class="field-input" data-f="liveUrl" value="' + escapeAttr(p.liveUrl) + '" placeholder="https://">' +
      '<span class="field-label">GitHub URL (optional)</span><input class="field-input" data-f="githubUrl" value="' + escapeAttr(p.githubUrl) + '" placeholder="https://github.com/…">' +
      '<span class="field-label">Case study URL (optional)</span><input class="field-input" data-f="caseStudyUrl" value="' + escapeAttr(p.caseStudyUrl) + '" placeholder="https://">' +
      '<span class="field-label">Status</span><div class="status-row">' + statusBtns + '</div>' +
      '<div class="check-row">' +
        '<label><input type="checkbox" data-f="featured" ' + (p.featured ? 'checked' : '') + '> Featured</label>' +
        '<label><input type="checkbox" data-f="visible" ' + (p.visible !== false ? 'checked' : '') + '> Show on portfolio</label>' +
      '</div>';

    var col3 = document.createElement('div');
    col3.innerHTML =
      '<span class="field-label">Thumbnail</span><div class="media-slot" data-slot="thumbnail"></div>' +
      '<span class="field-label">Screenshots</span><div class="shots-grid">' +
        [0, 1, 2, 3].map(function (i) { return '<div class="media-slot" data-slot="shot' + i + '"></div>'; }).join('') +
      '</div>' +
      '<span class="field-label">Display Image (used on homepage hero &amp; project card)</span>' +
      '<select class="field-input" data-f="displayImageKey">' +
        '<option value="">Thumbnail (default)</option>' +
        [0, 1, 2, 3].map(function (i) { return '<option value="shot' + i + '">Screenshot ' + (i + 1) + '</option>'; }).join('') +
      '</select>' +
      '<button type="button" class="btn btn-glass btn-sm" data-act="done">Done editing</button>';

    wrap.appendChild(col1); wrap.appendChild(col2); wrap.appendChild(col3);

    col1.querySelectorAll('[data-f]').forEach(function (el) {
      el.addEventListener('change', function () {
        p[el.getAttribute('data-f')] = el.type === 'number' ? (parseInt(el.value, 10) || 0) : el.value;
        touch(p); persist('Updated ' + p.name);
      });
    });
    col2.querySelectorAll('input[data-f]').forEach(function (el) {
      el.addEventListener('change', function () {
        var f = el.getAttribute('data-f');
        if (el.type === 'checkbox') p[f] = el.checked; else p[f] = el.value;
        touch(p);
        var msg = f === 'featured' ? (p.featured ? 'Marked "' + p.name + '" as featured' : 'Removed "' + p.name + '" from featured') : 'Updated ' + p.name;
        persist(msg);
      });
    });
    col2.querySelectorAll('[data-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        p.status = btn.getAttribute('data-status'); touch(p);
        persist('Changed status of "' + p.name + '" to ' + p.status);
      });
    });
    col3.querySelector('[data-f="displayImageKey"]').value = p.displayImageKey || '';
    col3.querySelector('[data-f="displayImageKey"]').addEventListener('change', function (e) {
      p.displayImageKey = e.target.value; touch(p); persist('Changed display image for "' + p.name + '"');
    });
    col3.querySelector('[data-act="done"]').addEventListener('click', function () { state.editingId = null; render(); });

    renderMediaSlot(col3.querySelector('[data-slot="thumbnail"]'), p.thumbnail, null, 'Thumbnail', function (dataUrl) {
      p.thumbnail = dataUrl; touch(p); persist('Uploaded thumbnail for "' + p.name + '"');
    });
    [0, 1, 2, 3].forEach(function (i) {
      renderMediaSlot(col3.querySelector('[data-slot="shot' + i + '"]'), p.screenshots[i], null, 'Screenshot ' + (i + 1), function (dataUrl) {
        p.screenshots[i] = dataUrl; touch(p); persist('Uploaded screenshot ' + (i + 1) + ' for "' + p.name + '"');
      });
    });

    return wrap;
  }

  function renderMediaSlot(el, dataUrl, crop, label, onSet, onCropSave) {
    el.innerHTML = '';
    if (dataUrl) {
      var img = document.createElement('img');
      img.src = dataUrl;
      img.style.width = '100%'; img.style.height = '100%'; img.style.objectFit = 'cover'; img.style.position = 'absolute'; img.style.inset = '0';
      var editBtn = document.createElement('button');
      editBtn.type = 'button'; editBtn.className = 'remove'; editBtn.style.left = '6px'; editBtn.style.right = 'auto'; editBtn.textContent = 'Crop';
      editBtn.addEventListener('click', function (e) { e.stopPropagation(); openImageEditor(dataUrl, label, onSet); });
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'remove'; rm.textContent = 'Remove';
      rm.addEventListener('click', function (e) { e.stopPropagation(); onSet(null); });
      el.appendChild(img); el.appendChild(editBtn); el.appendChild(rm);
    } else {
      var hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = 'Click to upload image';
      el.appendChild(hint);
    }
    el.onclick = function (e) {
      if (e.target.classList.contains('remove')) return;
      var input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*';
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        fileToDataUrl(file, onSet);
      });
      input.click();
    };
  }

  /* ---------- Image editor: drag the crop box edges/corners to choose what shows.
     The selected rectangle is baked into the saved image (canvas export) — no
     runtime transform math, no distortion, always fills the frame cleanly. ---------- */
  function openImageEditor(dataUrl, label, onSet) {
    var srcImg = new Image();
    srcImg.onload = function () {
      var natW = srcImg.naturalWidth, natH = srcImg.naturalHeight;
      var CW = 420, CH = 300;

      var backdrop = document.createElement('div');
      backdrop.className = 'img-editor-backdrop';
      backdrop.innerHTML =
        '<div class="img-editor">' +
          '<h3>Crop ' + escapeHtml(label) + '</h3>' +
          '<div class="crop-stage" style="position:relative;width:' + CW + 'px;height:' + CH + 'px;margin:0 auto;background:#000;overflow:hidden;border-radius:12px">' +
            '<img class="crop-bg" src="' + dataUrl + '" style="position:absolute;pointer-events:none;user-select:none">' +
            '<div class="crop-box"><div class="crop-handle" data-h="nw"></div><div class="crop-handle" data-h="ne"></div><div class="crop-handle" data-h="sw"></div><div class="crop-handle" data-h="se"></div></div>' +
          '</div>' +
          '<p style="font-size:12px;color:var(--text2);margin:10px 0 0">Drag the corners to resize, drag inside the box to move it.</p>' +
          '<div class="img-editor-actions">' +
            '<button type="button" class="btn btn-glass" data-act="reset">Reset</button>' +
            '<button type="button" class="btn btn-glass" data-act="cancel">Cancel</button>' +
            '<button type="button" class="btn btn-primary" data-act="save">Save Crop</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(backdrop);

      var bgImg = backdrop.querySelector('.crop-bg');
      var box = backdrop.querySelector('.crop-box');
      var stage = backdrop.querySelector('.crop-stage');

      var imgAspect = natW / natH, stageAspect = CW / CH, dispW, dispH, offX, offY;
      if (imgAspect > stageAspect) { dispW = CW; dispH = CW / imgAspect; offX = 0; offY = (CH - dispH) / 2; }
      else { dispH = CH; dispW = CH * imgAspect; offY = 0; offX = (CW - dispW) / 2; }
      bgImg.style.width = dispW + 'px'; bgImg.style.height = dispH + 'px';
      bgImg.style.left = offX + 'px'; bgImg.style.top = offY + 'px';

      var TARGET_RATIO = 16 / 10;
      var boxRect;
      function defaultBox() {
        var w = dispW, h = w / TARGET_RATIO;
        if (h > dispH) { h = dispH; w = h * TARGET_RATIO; }
        return { w: w, h: h, x: offX + (dispW - w) / 2, y: offY + (dispH - h) / 2 };
      }
      boxRect = defaultBox();

      function applyBox() {
        box.style.width = boxRect.w + 'px'; box.style.height = boxRect.h + 'px';
        box.style.left = boxRect.x + 'px'; box.style.top = boxRect.y + 'px';
      }
      applyBox();

      function clampBox() {
        boxRect.w = Math.max(40, Math.min(boxRect.w, dispW));
        boxRect.h = boxRect.w / TARGET_RATIO;
        if (boxRect.h > dispH) { boxRect.h = dispH; boxRect.w = boxRect.h * TARGET_RATIO; }
        boxRect.x = Math.max(offX, Math.min(boxRect.x, offX + dispW - boxRect.w));
        boxRect.y = Math.max(offY, Math.min(boxRect.y, offY + dispH - boxRect.h));
      }

      box.addEventListener('pointerdown', function (e) {
        if (e.target.classList.contains('crop-handle')) return;
        e.preventDefault();
        var startX = e.clientX, startY = e.clientY, ox = boxRect.x, oy = boxRect.y;
        box.setPointerCapture(e.pointerId);
        function move(ev) {
          boxRect.x = ox + (ev.clientX - startX);
          boxRect.y = oy + (ev.clientY - startY);
          clampBox(); applyBox();
        }
        function up() { box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); }
        box.addEventListener('pointermove', move);
        box.addEventListener('pointerup', up);
      });

      backdrop.querySelectorAll('.crop-handle').forEach(function (handle) {
        handle.addEventListener('pointerdown', function (e) {
          e.preventDefault(); e.stopPropagation();
          var corner = handle.getAttribute('data-h');
          var startX = e.clientX;
          var startW = boxRect.w, startX0 = boxRect.x, startY0 = boxRect.y;
          handle.setPointerCapture(e.pointerId);
          function move(ev) {
            var dx = ev.clientX - startX;
            var sign = (corner === 'ne' || corner === 'se') ? 1 : -1;
            var newW = Math.max(40, startW + dx * sign);
            if (corner === 'nw' || corner === 'sw') boxRect.x = startX0 + (startW - newW);
            boxRect.w = newW; boxRect.h = newW / TARGET_RATIO;
            if (corner === 'nw' || corner === 'ne') boxRect.y = startY0 + (startW / TARGET_RATIO - boxRect.h);
            clampBox(); applyBox();
          }
          function up() { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); }
          handle.addEventListener('pointermove', move);
          handle.addEventListener('pointerup', up);
        });
      });

      backdrop.querySelector('[data-act="reset"]').addEventListener('click', function () { boxRect = defaultBox(); applyBox(); });
      backdrop.querySelector('[data-act="cancel"]').addEventListener('click', close);
      backdrop.querySelector('[data-act="save"]').addEventListener('click', function () {
        var relX = (boxRect.x - offX) / dispW, relY = (boxRect.y - offY) / dispH;
        var relW = boxRect.w / dispW, relH = boxRect.h / dispH;
        var sx = relX * natW, sy = relY * natH, sw = relW * natW, sh = relH * natH;
        var canvas = document.createElement('canvas');
        canvas.width = 1280; canvas.height = 800;
        canvas.getContext('2d').drawImage(srcImg, sx, sy, sw, sh, 0, 0, 1280, 800);
        onSet(canvas.toDataURL('image/jpeg', 0.92));
        close();
      });

      function close() { backdrop.remove(); }
      backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });
    };
    srcImg.src = dataUrl;
  }

  function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function escapeAttr(s) { return escapeHtml(s); }

  function waLink(msg) { return 'https://wa.me/254740160127?text=' + encodeURIComponent(msg); }
  function renderInquiries() {
    var unread = state.inquiries.filter(function (q) { return !q.read; }).length;
    document.getElementById('unreadLabel').textContent = unread + ' unread';
    var root = document.getElementById('inquiriesList');
    root.innerHTML = '';
    state.inquiries.forEach(function (q) {
      var card = document.createElement('div');
      card.className = 'card inquiry-card';
      var when = new Date(q.time);
      var timeLabel = isNaN(when.getTime()) ? q.time : when.toLocaleString();
      card.innerHTML =
        '<div class="inquiry-top">' +
          (q.read ? '' : '<span style="width:7px;height:7px;border-radius:50%;background:var(--accent)"></span>') +
          '<p style="font-weight:600;font-size:15px;margin:0">' + escapeHtml(q.name) + '</p>' +
          '<span class="tag">' + q.channel + '</span>' +
          '<span class="time">' + escapeHtml(timeLabel) + '</span>' +
        '</div>' +
        '<p class="inquiry-msg">' + escapeHtml(q.message) + '</p>' +
        '<div class="inquiry-actions">' +
          '<button type="button" class="btn btn-glass btn-sm" data-act="toggle">' + (q.read ? 'Mark unread' : 'Mark as read') + '</button>' +
          '<a href="' + (q.channel === 'WhatsApp' ? waLink('Hi ' + q.name.split(' ')[0] + ', thanks for reaching out —') : ('mailto:' + q.contact + '?subject=' + encodeURIComponent('Re: your inquiry'))) + '" target="_blank" rel="noopener" class="btn btn-glass btn-sm">Reply on ' + q.channel + '</a>' +
        '</div>';
      card.querySelector('[data-act="toggle"]').addEventListener('click', function () {
        q.read = !q.read;
        GMProjects.saveInquiries(state.inquiries);
        render();
      });
      root.appendChild(card);
    });
  }

  function renderSettings() {
    var available = GMProjects.isAvailable();
    var sw = document.getElementById('availSwitch');
    sw.style.background = available ? '#22C55E' : 'var(--bg2)';
    sw.querySelector('.knob').style.transform = available ? 'translateX(22px)' : 'none';
    document.getElementById('availLabel').textContent = available ? 'Available' : 'Booked';
    sw.onclick = function () { GMProjects.setAvailable(!available); GMProjects.addActivity('Availability set to ' + (!available ? 'Available' : 'Booked')); renderSettings(); };
    document.getElementById('appearanceToggleLabel').textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? 'Switch to light' : 'Switch to dark';
    document.getElementById('exportCsvBtn').onclick = function () {
      var rows = [['Name', 'Channel', 'Time', 'Contact', 'Message']].concat(state.inquiries.map(function (q) { return [q.name, q.channel, q.time, q.contact, q.message]; }));
      var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = 'inquiries.csv'; a.click();
      URL.revokeObjectURL(url);
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme(); initLock(); initTabs();
    document.getElementById('appearanceToggleBtn').addEventListener('click', function () { document.getElementById('adminThemeToggle').click(); });
    render();
  });
})();

/* Visitor site behavior — reads only saved project data via GMProjects. No admin/editor UI here. */
(function () {
  var THEME_KEY = 'gm-theme';
  var WA_NUMBER = '254740160127';
  function waLink(msg) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg); }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    renderThemeIcon(theme);
    document.getElementById('themeToggle').addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      renderThemeIcon(next);
    });
  }
  function renderThemeIcon(theme) {
    var btn = document.getElementById('themeToggle');
    btn.innerHTML = theme === 'dark'
      ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
      : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }

  function initNav() {
    var nav = document.getElementById('nav');
    function onScroll() {
      nav.classList.toggle('scrolled', window.scrollY > 20);
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var pct = h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0;
      document.getElementById('scrollProgress').style.width = pct + '%';
      var timeline = document.getElementById('timeline');
      if (timeline) {
        var rect = timeline.getBoundingClientRect();
        var progress = (window.innerHeight * 0.75 - rect.top) / rect.height;
        document.getElementById('timelineFill').style.height = Math.max(0, Math.min(1, progress)) * 100 + '%';
      }
      document.getElementById('backToTopBtn').classList.toggle('show', window.scrollY > 700);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var sections = ['work', 'services', 'about', 'contact'];
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          document.querySelectorAll('[data-section]').forEach(function (a) {
            a.classList.toggle('active', a.getAttribute('data-section') === e.target.id);
          });
        }
      });
    }, { threshold: 0.5 });
    sections.forEach(function (id) { var el = document.getElementById(id); if (el) observer.observe(el); });

    document.querySelectorAll('a[data-section]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        var el = document.getElementById(a.getAttribute('data-section'));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        closeMobileMenu();
      });
    });
    ['startProjectBtn', 'heroContactBtn'].forEach(function (id) {
      document.getElementById(id).addEventListener('click', function () {
        document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
      });
    });
    document.getElementById('viewWorkBtn').addEventListener('click', function () {
      document.getElementById('work').scrollIntoView({ behavior: 'smooth' });
    });
    document.getElementById('footerTopBtn').addEventListener('click', topScroll);
    document.getElementById('backToTopBtn').addEventListener('click', topScroll);
  }
  function topScroll() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

  function openMobileMenu() { document.getElementById('mobileMenu').classList.add('open'); }
  function closeMobileMenu() { document.getElementById('mobileMenu').classList.remove('open'); }
  function initMobileMenu() {
    function checkMobile() {
      var isMobile = window.innerWidth < 860;
      document.getElementById('mobileMenuBtn').style.display = isMobile ? 'inline-flex' : 'none';
      if (!isMobile) closeMobileMenu();
    }
    window.addEventListener('resize', checkMobile);
    checkMobile();
    document.getElementById('mobileMenuBtn').addEventListener('click', openMobileMenu);
    document.getElementById('mobileMenuClose').addEventListener('click', closeMobileMenu);
    document.getElementById('mobileStartBtn').addEventListener('click', function () {
      closeMobileMenu();
      document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
    });
  }

  function initReveal() {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { observer.observe(el); });
  }

  function initTilt() {
    var wrap = document.getElementById('heroTilt');
    if (!wrap || !window.matchMedia('(pointer: fine)').matches) return;
    window.addEventListener('mousemove', function (e) {
      var rect = wrap.getBoundingClientRect();
      var dx = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
      var dy = (e.clientY - (rect.top + rect.height / 2)) / rect.height;
      wrap.style.transform = 'perspective(1200px) rotateY(' + dx * 4 + 'deg) rotateX(' + (-dy * 4) + 'deg)';
    });
  }

  function initCounters() {
    var section = document.getElementById('statsSection');
    if (!section) return;
    var started = false;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !started) {
          started = true;
          document.querySelectorAll('[data-count]').forEach(function (el) {
            var to = parseFloat(el.getAttribute('data-count'));
            var suffix = el.getAttribute('data-suffix') || '';
            var start = performance.now(), duration = 1200;
            function step(now) {
              var t = Math.min(1, (now - start) / duration);
              var eased = 1 - Math.pow(1 - t, 3);
              el.textContent = Math.round(eased * to) + suffix;
              if (t < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
          });
          observer.disconnect();
        }
      });
    }, { threshold: 0.4 });
    observer.observe(section);
  }

  function renderAvailability() {
    var available = GMProjects.isAvailable();
    var text = available ? 'Available for new projects — Nairobi, Kenya' : 'Currently booked — Nairobi, Kenya';
    var color = available ? '#22C55E' : '#F59E0B';
    ['heroDot', 'heroDot2'].forEach(function (id) { document.getElementById(id).style.background = color; });
    document.getElementById('heroStatusText').textContent = text;
    document.getElementById('heroStatusText2').textContent = text;
    document.getElementById('statAvailable').textContent = available ? 'Available' : 'Booked';
  }

  function renderHero(projects) {
    var featured = GMProjects.featuredProject(projects);
    var fallback = document.getElementById('heroFallback');
    var preview = document.getElementById('heroPreview');
    var existingImg = preview.querySelector('img');
    if (existingImg) existingImg.remove();
    if (featured) {
      document.getElementById('heroMonogram').textContent = GMProjects.initials(featured.name);
      document.getElementById('heroFallbackTitle').textContent = featured.name;
      document.getElementById('heroFallbackUrl').textContent = GMProjects.urlLabel(featured.liveUrl);
      var dotColor = featured.status === 'Live' ? '#22C55E' : featured.status === 'In Progress' ? '#F59E0B' : '#9CA3AF';
      document.getElementById('heroBadge').textContent = '● ' + featured.status + ' — ' + featured.name;
      document.getElementById('heroBadge').style.color = '';
      var img = GMProjects.resolveDisplayImage(featured);
      if (img) {
        fallback.style.display = 'none';
        var el = document.createElement('img');
        el.src = img; el.alt = featured.name + ' preview';
        preview.appendChild(el);
      } else {
        fallback.style.display = '';
      }
    } else {
      document.getElementById('heroMonogram').textContent = 'GM';
      document.getElementById('heroFallbackTitle').textContent = 'Gerry Mwai';
      document.getElementById('heroFallbackUrl').textContent = 'Portfolio';
      document.getElementById('heroBadge').textContent = '● Featured project';
      fallback.style.display = '';
    }
  }

  function renderProjects(projects) {
    var list = GMProjects.visibleSorted(projects);
    var root = document.getElementById('projectsList');
    root.innerHTML = '';
    list.forEach(function (p, i) {
      var img = GMProjects.resolveDisplayImage(p);
      var tags = (p.technologies || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var showLiveLink = p.status === 'Live' && !!p.liveUrl;
      var card = document.createElement('div');
      card.className = 'card project-card';
      card.setAttribute('data-reveal', '');
      card.innerHTML =
        '<div class="project-grid">' +
          '<div class="project-media">' +
            (img ? '<img src="' + escapeHtml(img) + '" alt="' + escapeHtml(p.name) + ' preview">' :
              '<div class="hero-fallback"><div class="hero-monogram">' + GMProjects.initials(p.name) + '</div><strong>' + escapeHtml(p.name) + '</strong><span>' + escapeHtml(GMProjects.urlLabel(p.liveUrl)) + '</span></div>') +
          '</div>' +
          '<div>' +
            '<p class="project-num">' + String(i + 1).padStart(2, '0') + '</p>' +
            '<h3 class="project-name">' + escapeHtml(p.name) + '</h3>' +
            '<div class="project-tags">' + tags.map(function (t) { return '<span class="tag">' + escapeHtml(t) + '</span>'; }).join('') + '</div>' +
            '<p class="project-copy">' + escapeHtml(p.description || '') + '</p>' +
            '<div class="project-actions">' +
              (showLiveLink ? '<a href="' + safeUrl(p.liveUrl) + '" target="_blank" rel="noopener" class="btn btn-primary">Visit Live Site <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg></a>' : '') +
              '<span class="tag">' + escapeHtml(p.status) + '</span>' +
              (p.caseStudyUrl ? '<a href="' + safeUrl(p.caseStudyUrl) + '" target="_blank" rel="noopener" class="btn btn-glass">Case Study</a>' : '<button type="button" class="btn btn-glass btn-disabled" title="Case study coming soon">Case Study</button>') +
              (p.liveUrl ? '<button type="button" class="btn btn-glass copy-link-btn" data-url="' + safeUrl(p.liveUrl) + '">Copy link</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>';
      root.appendChild(card);
    });
    root.querySelectorAll('.copy-link-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = btn.getAttribute('data-url');
        try { navigator.clipboard.writeText(url); } catch (e) {}
        var original = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(function () { btn.textContent = original; }, 2000);
      });
    });
    initReveal();
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // escapeHtml alone would still permit javascript: URIs in an href.
  // Only http(s) links are ever emitted.
  function safeUrl(u) {
    u = String(u || '').trim();
    return /^https?:\/\//i.test(u) ? escapeHtml(u) : '';
  }

  function renderTech() {
    var root = document.getElementById('techRow');
    root.innerHTML = '';
    GMProjects.loadTechs().forEach(function (tc) {
      var wrap = document.createElement('div');
      wrap.className = 'tech-pill-wrap';
      wrap.innerHTML = '<span class="tag tech-pill">' + escapeHtml(tc.name) + '</span><div class="tech-tip">' + escapeHtml(tc.desc) + '</div>';
      wrap.addEventListener('mouseenter', function () { wrap.classList.add('open'); });
      wrap.addEventListener('mouseleave', function () { wrap.classList.remove('open'); });
      wrap.addEventListener('click', function () { wrap.classList.toggle('open'); });
      root.appendChild(wrap);
    });
  }

  var STARTERS = [
    { label: 'New business website', msg: "Hi Gerry, I'd like a new business website. Here's what my company does:" },
    { label: 'Redesign my site', msg: 'Hi Gerry, I want to redesign my existing website. This is the current link:' },
    { label: 'Landing page', msg: 'Hi Gerry, I need a landing page for a campaign launching soon.' },
    { label: 'Maintenance & fixes', msg: 'Hi Gerry, I need help maintaining and fixing an existing website.' },
    { label: 'Just a question', msg: 'Hi Gerry, I have a quick question about your web design work.' }
  ];
  function renderWaPanel() {
    var list = document.getElementById('waStarterList');
    STARTERS.forEach(function (s) {
      var a = document.createElement('a');
      a.href = waLink(s.msg); a.target = '_blank'; a.rel = 'noopener'; a.textContent = s.label;
      list.appendChild(a);
    });
    var panel = document.getElementById('waPanel');
    document.getElementById('waFabBtn').addEventListener('click', function () { panel.classList.toggle('open'); });
  }

  function initComposer() {
    var msgType = null, msgWhen = null;
    var typeOptions = ['New business website', 'Landing page', 'Website redesign', 'Maintenance'];
    var whenOptions = ['ASAP', 'This month', 'In 1–3 months', 'Just exploring'];
    function renderChips(containerId, options, get, set) {
      var root = document.getElementById(containerId);
      root.innerHTML = '';
      options.forEach(function (o) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'chip'; btn.textContent = o;
        btn.addEventListener('click', function () { set(get() === o ? null : o); update(); });
        root.appendChild(btn);
      });
    }
    function update() {
      document.querySelectorAll('#typeChips .chip').forEach(function (b, i) { b.classList.toggle('active', typeOptions[i] === msgType); });
      document.querySelectorAll('#whenChips .chip').forEach(function (b, i) { b.classList.toggle('active', whenOptions[i] === msgWhen); });
      var msg = "Hi Gerry, I'm interested in " + (msgType || 'a website project').toLowerCase() +
        (msgWhen ? ' — timeline: ' + msgWhen.toLowerCase() : '') + ". Here's a bit about my business:";
      document.getElementById('msgPreviewText').textContent = msg;
      document.getElementById('waComposedLink').href = waLink(msg);
    }
    renderChips('typeChips', typeOptions, function () { return msgType; }, function (v) { msgType = v; });
    renderChips('whenChips', whenOptions, function () { return msgWhen; }, function (v) { msgWhen = v; });
    update();
  }

  function initCopyEmail() {
    var btn = document.getElementById('copyEmailBtn');
    btn.addEventListener('click', function () {
      try { navigator.clipboard.writeText('mwaicreates@gmail.com'); } catch (e) {}
      var original = btn.innerHTML;
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Copied!';
      setTimeout(function () { btn.innerHTML = original; }, 2000);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme(); initNav(); initMobileMenu(); initTilt(); initCounters(); renderTech(); renderWaPanel(); initComposer(); initCopyEmail();
    GMProjects.trackPageView();
    var projects = GMProjects.loadProjects();
    renderAvailability(); renderHero(projects); renderProjects(projects);
    initReveal();
    window.addEventListener('storage', function (e) {
      if (e.key === GMProjects.PROJECTS_KEY || e.key === 'gm-available') {
        var fresh = GMProjects.loadProjects();
        renderAvailability(); renderHero(fresh); renderProjects(fresh);
      }
      if (e.key === 'gm-techs-v1') renderTech();
    });
  });
})();

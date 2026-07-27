/* Shared data layer — used by main.js (visitor site) and admin.js (CMS). */
(function (global) {
  var PROJECTS_KEY = 'gm-projects-v1';
  var AVAILABLE_KEY = 'gm-available';
  var INQUIRIES_KEY = 'gm-inquiries-v1';
  var ACTIVITY_KEY = 'gm-activity-v1';
  var VIEWS_KEY = 'gm-page-views';

  var DEFAULT_CROP = { scale: 1, x: 0, y: 0, rot: 0 };
  function freshCrop() { return Object.assign({}, DEFAULT_CROP); }

  var DEFAULTS = [
    {
      id: 'p-zuhri', name: 'Zuhri Medicare', client: 'Zuhri Medicare', category: 'Healthcare',
      description: 'A full clinic website — services, doctors, appointment booking, and WhatsApp contact, built for trust and clarity.',
      technologies: 'HTML, CSS, JavaScript, Vercel', liveUrl: 'https://zuhri-medicare.vercel.app/', githubUrl: '', caseStudyUrl: '',
      status: 'Live', featured: true, visible: true, order: 1,
      thumbnail: null, thumbnailCrop: freshCrop(),
      screenshots: [null, null, null, null], screenshotCrops: [freshCrop(), freshCrop(), freshCrop(), freshCrop()],
      displayImageKey: '', createdAt: 1735689600000, updatedAt: 1735689600000
    },
    {
      id: 'p-abc', name: 'ABC Motors', client: 'ABC Motors', category: 'Automotive',
      description: 'A full business website for an automotive dealership — inventory showcase, service booking, and a fast, mobile-first build.',
      technologies: 'HTML, CSS, JavaScript, Vercel', liveUrl: 'https://abc-motors-bice.vercel.app', githubUrl: '', caseStudyUrl: '',
      status: 'Live', featured: false, visible: true, order: 2,
      thumbnail: null, thumbnailCrop: freshCrop(),
      screenshots: [null, null, null, null], screenshotCrops: [freshCrop(), freshCrop(), freshCrop(), freshCrop()],
      displayImageKey: '', createdAt: 1735776000000, updatedAt: 1735776000000
    }
  ];

  function normalizeProject(p) {
    if (typeof p.thumbnail === 'undefined' || (p.thumbnail && typeof p.thumbnail !== 'string')) p.thumbnail = null;
    if (!Array.isArray(p.screenshots)) p.screenshots = [null, null, null, null];
    while (p.screenshots.length < 4) p.screenshots.push(null);
    if (!p.thumbnailCrop) p.thumbnailCrop = freshCrop();
    if (!Array.isArray(p.screenshotCrops)) p.screenshotCrops = [freshCrop(), freshCrop(), freshCrop(), freshCrop()];
    while (p.screenshotCrops.length < 4) p.screenshotCrops.push(freshCrop());
    if (!p.createdAt) p.createdAt = Date.now();
    if (!p.updatedAt) p.updatedAt = p.createdAt;
    return p;
  }

  function loadProjects() {
    try {
      var raw = localStorage.getItem(PROJECTS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed.map(normalizeProject);
      }
    } catch (e) {}
    return DEFAULTS.map(function (p) { return normalizeProject(JSON.parse(JSON.stringify(p))); });
  }

  function saveProjects(list) {
    try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function newProject() {
    var id = 'p' + Date.now();
    var now = Date.now();
    return {
      id: id, name: 'Untitled Project', client: '', description: '', category: '', technologies: '',
      liveUrl: '', githubUrl: '', caseStudyUrl: '', status: 'Draft', featured: false, visible: true,
      order: 0, thumbnail: null, thumbnailCrop: freshCrop(),
      screenshots: [null, null, null, null], screenshotCrops: [freshCrop(), freshCrop(), freshCrop(), freshCrop()],
      displayImageKey: '', createdAt: now, updatedAt: now
    };
  }

  function duplicateProject(p) {
    var id = 'p' + Date.now();
    var now = Date.now();
    return Object.assign({}, p, {
      id: id, name: p.name + ' (Copy)', screenshots: p.screenshots.slice(),
      screenshotCrops: p.screenshotCrops.map(function (c) { return Object.assign({}, c); }),
      thumbnailCrop: Object.assign({}, p.thumbnailCrop), displayImageKey: p.displayImageKey,
      createdAt: now, updatedAt: now
    });
  }

  function initials(name) {
    return (name || 'GM').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase() || 'GM';
  }

  function urlLabel(url) {
    if (!url) return 'Not published yet';
    try { return new URL(url).hostname.replace(/^www\./, ''); }
    catch (e) { return url.replace(/^https?:\/\//, '').replace(/\/$/, ''); }
  }

  function statusColor(status) {
    if (status === 'Live') return '#16A34A';
    if (status === 'In Progress') return '#F59E0B';
    if (status === 'Archived') return '#9CA3AF';
    return '#666666';
  }

  function visibleSorted(list) {
    return list.filter(function (p) { return p.visible !== false; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }

  function featuredProject(list) {
    var vis = visibleSorted(list);
    var featured = vis.filter(function (p) { return p.featured; });
    return featured[0] || vis[0] || null;
  }

  function resolveDisplayImage(p) {
    if (!p) return null;
    var key = p.displayImageKey || '';
    if (key === 'thumbnail' || !key) return p.thumbnail || null;
    var m = /^shot(\d)$/.exec(key);
    if (m) return p.screenshots[+m[1]] || p.thumbnail || null;
    return p.thumbnail || null;
  }

  function resolveDisplayCrop(p) {
    if (!p) return freshCrop();
    var key = p.displayImageKey || '';
    if (key === 'thumbnail' || !key) return p.thumbnailCrop || freshCrop();
    var m = /^shot(\d)$/.exec(key);
    if (m && p.screenshots[+m[1]]) return p.screenshotCrops[+m[1]] || freshCrop();
    return p.thumbnailCrop || freshCrop();
  }

  function cropTransform(crop) {
    crop = crop || freshCrop();
    return 'translate(' + (crop.x || 0) + '%, ' + (crop.y || 0) + '%) scale(' + (crop.scale || 1) + ') rotate(' + (crop.rot || 0) + 'deg)';
  }

  function isAvailable() {
    try {
      var v = localStorage.getItem(AVAILABLE_KEY);
      if (v === null) return true;
      return v === '1';
    } catch (e) { return true; }
  }

  function setAvailable(val) {
    try { localStorage.setItem(AVAILABLE_KEY, val ? '1' : '0'); } catch (e) {}
  }

  var DEFAULT_INQUIRIES = [
    { id: 'q1', name: 'Faith Kimani', channel: 'WhatsApp', time: '2026-01-05T08:42:00Z', message: 'Hi Gerry — we run a dental clinic in Westlands and need a new site with online booking. What would a project like this cost?', contact: '254712345001', read: false },
    { id: 'q2', name: 'Brian Otieno', channel: 'Email', time: '2026-01-04T10:00:00Z', message: 'Following up on the landing page for our car hire service. Can we schedule a call this week?', contact: 'brian.otieno@example.com', read: false },
    { id: 'q3', name: 'Sarah Wanjiru', channel: 'Email', time: '2026-01-02T09:00:00Z', message: 'Loved the ABC Motors site. Do you also handle ongoing maintenance for existing WordPress sites?', contact: 'sarah.wanjiru@example.com', read: true }
  ];
  function loadInquiries() {
    try {
      var raw = localStorage.getItem(INQUIRIES_KEY);
      if (raw) { var parsed = JSON.parse(raw); if (Array.isArray(parsed)) return parsed; }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_INQUIRIES));
  }
  function saveInquiries(list) { try { localStorage.setItem(INQUIRIES_KEY, JSON.stringify(list)); } catch (e) {} }

  function loadActivity() {
    try { var raw = localStorage.getItem(ACTIVITY_KEY); if (raw) { var p = JSON.parse(raw); if (Array.isArray(p)) return p; } } catch (e) {}
    return [];
  }
  function addActivity(text) {
    var list = loadActivity();
    list.unshift({ text: text, time: Date.now() });
    if (list.length > 30) list = list.slice(0, 30);
    try { localStorage.setItem(ACTIVITY_KEY, JSON.stringify(list)); } catch (e) {}
    return list;
  }

  function trackPageView() {
    try {
      var n = parseInt(localStorage.getItem(VIEWS_KEY) || '0', 10) || 0;
      localStorage.setItem(VIEWS_KEY, String(n + 1));
    } catch (e) {}
  }
  function getPageViews() {
    try { return parseInt(localStorage.getItem(VIEWS_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }

  var TECHS_KEY = 'gm-techs-v1';
  var DEFAULT_TECHS = [
    { name: 'HTML', desc: 'Semantic, accessible markup as the foundation of every build.' },
    { name: 'CSS', desc: 'Modern layout — Grid, Flexbox, and fluid responsive systems.' },
    { name: 'JavaScript', desc: 'Interactions, animations, and dynamic behavior.' },
    { name: 'GitHub', desc: 'Version control and collaboration on every project.' },
    { name: 'Vercel', desc: 'Fast, reliable hosting and deployment.' },
    { name: 'Figma', desc: 'Designing layouts and interfaces before a line of code.' },
    { name: 'Framer', desc: 'Rapid, animation-rich prototypes and marketing pages.' },
    { name: 'Claude', desc: 'AI-assisted development and problem solving.' },
    { name: 'ChatGPT', desc: 'Drafting copy and accelerating research.' }
  ];
  function loadTechs() {
    try {
      var raw = localStorage.getItem(TECHS_KEY);
      if (raw) { var p = JSON.parse(raw); if (Array.isArray(p)) return p; }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_TECHS));
  }
  function saveTechs(list) { try { localStorage.setItem(TECHS_KEY, JSON.stringify(list)); } catch (e) {} }

  function timeAgo(ts) {
    var diff = Date.now() - ts;
    var m = Math.floor(diff / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return m + 'm ago';
    var h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    var d = Math.floor(h / 24);
    if (d < 30) return d + 'd ago';
    return new Date(ts).toLocaleDateString();
  }

  global.GMProjects = {
    PROJECTS_KEY: PROJECTS_KEY, INQUIRIES_KEY: INQUIRIES_KEY, ACTIVITY_KEY: ACTIVITY_KEY,
    loadProjects: loadProjects, saveProjects: saveProjects,
    newProject: newProject, duplicateProject: duplicateProject,
    initials: initials, urlLabel: urlLabel, statusColor: statusColor,
    visibleSorted: visibleSorted, featuredProject: featuredProject,
    resolveDisplayImage: resolveDisplayImage, resolveDisplayCrop: resolveDisplayCrop, cropTransform: cropTransform, freshCrop: freshCrop,
    isAvailable: isAvailable, setAvailable: setAvailable,
    loadInquiries: loadInquiries, saveInquiries: saveInquiries,
    loadActivity: loadActivity, addActivity: addActivity,
    loadTechs: loadTechs, saveTechs: saveTechs,
    trackPageView: trackPageView, getPageViews: getPageViews, timeAgo: timeAgo
  };
})(window);

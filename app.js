/* ── STATE ───────────────────────────────────────────────── */
let posts = [];
let activeCategory = 'all';
let currentPostId = null;

/* ── INIT ────────────────────────────────────────────────── */
async function init() {
  try {
    const res = await fetch('./posts.json');
    posts = await res.json();
    posts.sort((a, b) => new Date(b.date) - new Date(a.date));
    renderHome();
    setupNav();
    setupSearch();
    updateMastheadDate();
  } catch (e) {
    console.error('Could not load posts.json:', e);
    document.getElementById('app').innerHTML =
      '<p style="text-align:center;padding:80px;color:#7a6e5e;font-family:Georgia,serif;font-style:italic">Could not load posts. Make sure posts.json is in the same folder and you\'re running via a local server.</p>';
  }
}

/* ── HELPERS ─────────────────────────────────────────────── */
function fmtDate(str) {
  return new Date(str).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function showPage(id) {
  ['page-home','page-post','page-results'].forEach(p => {
    const el = document.getElementById(p);
    if (el) el.style.display = p === id ? 'block' : 'none';
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome() {
  activeCategory = 'all';
  document.querySelectorAll('.nav-cat').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
  currentPostId = null;
  renderHome();
  showPage('page-home');
}
window.goHome = goHome;

function updateMastheadDate() {
  document.getElementById('mastheadDate').textContent =
    new Date().toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' });
}

/* ── NAV ─────────────────────────────────────────────────── */
function setupNav() {
  document.querySelectorAll('.nav-cat').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      document.querySelectorAll('.nav-cat').forEach(b => b.classList.toggle('active', b === btn));
      if (activeCategory === 'all') {
        goHome();
      } else {
        filterByCategory(activeCategory);
      }
    });
  });

  // Footer cats
  const cats = [...new Set(posts.map(p => p.category))];
  const fc = document.getElementById('footerCats');
  cats.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'footer-cat-btn';
    btn.textContent = cat;
    btn.addEventListener('click', () => filterByCategory(cat));
    fc.appendChild(btn);
  });
}

/* ── SEARCH ──────────────────────────────────────────────── */
function setupSearch() {
  const input = document.getElementById('searchInput');
  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = input.value.trim().toLowerCase();
      if (!q) { goHome(); return; }
      const results = posts.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        p.tags.some(t => t.toLowerCase().includes(q)) ||
        p.category.toLowerCase().includes(q)
      );
      showResults(`Search: "${input.value.trim()}"`, results);
    }, 280);
  });
}

/* ── HOME ────────────────────────────────────────────────── */
function renderHome() {
  renderFeatured();
  renderPostsList();
  renderSidebar();
}

function renderFeatured() {
  const featured = posts.filter(p => p.featured);
  const hero = featured[0];
  const secs = featured.slice(1, 3);
  const fl = document.getElementById('featuredLayout');
  if (!hero) { fl.style.display = 'none'; return; }

  fl.innerHTML = `
    <div class="hero-card" onclick="openPost(${hero.id})">
      <div class="hero-img-wrap">
        <img class="hero-img" src="${hero.cover}" alt="${hero.title}" loading="eager" />
      </div>
      <span class="hero-cat">${hero.category}</span>
      <h2 class="hero-title">${hero.title}</h2>
      <p class="hero-subtitle">${hero.subtitle}</p>
      <div class="hero-meta">
        <img class="hero-avatar" src="${hero.authorAvatar}" alt="${hero.author}" />
        <div class="hero-byline">
          <strong>${hero.author}</strong> &nbsp;·&nbsp; ${fmtDate(hero.date)} &nbsp;·&nbsp; ${hero.readTime} min read
        </div>
      </div>
    </div>
    <div class="secondary-featured">
      ${secs.map(p => `
        <div class="sec-card" onclick="openPost(${p.id})">
          <img class="sec-img" src="${p.cover}" alt="${p.title}" loading="lazy" />
          <span class="sec-cat">${p.category}</span>
          <h3 class="sec-title">${p.title}</h3>
          <p class="sec-excerpt">${p.excerpt}</p>
        </div>
      `).join('')}
    </div>
  `;
}

function renderPostsList() {
  const rest = posts.filter(p => !p.featured);
  const pl = document.getElementById('postsList');
  pl.innerHTML = rest.map(p => `
    <article class="post-card" onclick="openPost(${p.id})">
      <div class="pc-text">
        <span class="pc-cat">${p.category}</span>
        <h3 class="pc-title">${p.title}</h3>
        <p class="pc-excerpt">${p.excerpt}</p>
        <div class="pc-meta">
          <img class="pc-avatar" src="${p.authorAvatar}" alt="${p.author}" />
          <div class="pc-byline">
            <strong>${p.author}</strong> &nbsp;·&nbsp; ${fmtDate(p.date)} &nbsp;·&nbsp; ${p.readTime} min
          </div>
        </div>
      </div>
      <div class="pc-img-wrap">
        <img class="pc-img" src="${p.cover}" alt="${p.title}" loading="lazy" />
      </div>
    </article>
  `).join('');
}

function renderSidebar() {
  const cats = [...new Set(posts.map(p => p.category))];
  const catCounts = cats.map(c => ({ name: c, count: posts.filter(p => p.category === c).length }));
  const recent = posts.slice(0, 4);

  document.getElementById('sidebar').innerHTML = `
    <div class="sidebar-widget">
      <div class="widget-title">Categories</div>
      <ul class="cat-list">
        ${catCounts.map(c => `
          <li>
            <button onclick="filterByCategory('${c.name}')">${c.name}</button>
            <span class="cat-count">${c.count}</span>
          </li>
        `).join('')}
      </ul>
    </div>

    <div class="sidebar-widget">
      <div class="widget-title">Recent</div>
      ${recent.map(p => `
        <div class="recent-post" onclick="openPost(${p.id})">
          <img class="rp-img" src="${p.cover}" alt="${p.title}" loading="lazy" />
          <div class="rp-info">
            <div class="rp-cat">${p.category}</div>
            <div class="rp-title">${p.title}</div>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="sidebar-widget">
      <div class="newsletter-widget">
        <div class="widget-title">Newsletter</div>
        <p>New essays every week. No spam, ever.</p>
        <div class="newsletter-form">
          <input class="newsletter-input" type="email" placeholder="your@email.com" id="nlEmail" />
          <button class="newsletter-btn" onclick="handleNewsletter()">Subscribe</button>
        </div>
      </div>
    </div>
  `;
}

function handleNewsletter() {
  const input = document.getElementById('nlEmail');
  if (!input.value.includes('@')) { input.style.borderBottom = '1px solid red'; return; }
  input.value = '';
  const btn = document.querySelector('.newsletter-btn');
  btn.textContent = 'Subscribed ✓';
  btn.style.background = '#27ae60';
  setTimeout(() => { btn.textContent = 'Subscribe'; btn.style.background = ''; }, 3000);
}
window.handleNewsletter = handleNewsletter;

/* ── POST PAGE ───────────────────────────────────────────── */
function openPost(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;
  currentPostId = id;
  renderPost(post);
  showPage('page-post');
}
window.openPost = openPost;

function renderPost(post) {
  const related = posts
    .filter(p => p.id !== post.id && (p.category === post.category || p.tags.some(t => post.tags.includes(t))))
    .slice(0, 3);

  const bodyHtml = parseContent(post.content);

  document.getElementById('postLayout').innerHTML = `
    <div class="post-back">
      <button class="back-btn" onclick="goBack()">← Back</button>
      <span style="color:var(--muted2)"> / </span>
      <span style="color:var(--muted)">${post.category}</span>
    </div>

    <header class="post-header">
      <span class="post-cat">${post.category}</span>
      <h1 class="post-title">${post.title}</h1>
      <p class="post-subtitle">${post.subtitle}</p>
      <div class="post-meta">
        <img class="post-avatar" src="${post.authorAvatar}" alt="${post.author}" />
        <div class="post-author-info">
          <div class="post-author-name">${post.author}</div>
          <div class="post-author-meta">${fmtDate(post.date)} &nbsp;·&nbsp; ${post.readTime} min read</div>
        </div>
      </div>
    </header>

    <img class="post-cover" src="${post.cover}" alt="${post.title}" />

    <div class="post-body-wrap">
      <article class="post-article">${bodyHtml}</article>
      <aside class="post-sidebar">
        <div class="post-sidebar-inner">
          <div class="author-bio-box">
            <div class="ab-head">
              <img class="ab-avatar" src="${post.authorAvatar}" alt="${post.author}" />
              <div class="ab-name">${post.author}</div>
            </div>
            <p class="ab-text">${post.authorBio}</p>
          </div>

          <div style="margin-bottom:28px">
            <div class="related-title">Tags</div>
            <div class="post-tags">
              ${post.tags.map(t => `<span class="post-tag" onclick="filterByTag('${t}')">#${t}</span>`).join('')}
            </div>
          </div>

          ${related.length ? `
            <div class="related-posts">
              <div class="related-title">Related</div>
              ${related.map(r => `
                <div class="related-card" onclick="openPost(${r.id})">
                  <img class="rc-img" src="${r.cover}" alt="${r.title}" loading="lazy" />
                  <div class="rc-cat">${r.category}</div>
                  <div class="rc-title">${r.title}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </aside>
    </div>
  `;

  // Update page title
  document.title = `${post.title} — The Journal`;
}

function parseContent(content) {
  // Split on double newlines for paragraphs, handle ## headings
  const lines = content.split('\n');
  let html = '';
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    if (line.startsWith('## ')) {
      html += `<h2>${line.slice(3)}</h2>`;
    } else if (line.startsWith('### ')) {
      html += `<h3>${line.slice(4)}</h3>`;
    } else if (line.startsWith('# ')) {
      html += `<h2>${line.slice(2)}</h2>`;
    } else {
      // Inline formatting
      let para = line
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/`(.+?)`/g, '<code>$1</code>');
      html += `<p>${para}</p>`;
    }
    i++;
  }
  return html;
}

function goBack() {
  currentPostId = null;
  document.title = 'The Journal';
  if (activeCategory !== 'all') {
    filterByCategory(activeCategory);
  } else {
    goHome();
    showPage('page-home');
  }
}
window.goBack = goBack;

/* ── FILTER / RESULTS ────────────────────────────────────── */
function filterByCategory(cat) {
  activeCategory = cat;
  document.querySelectorAll('.nav-cat').forEach(b => b.classList.toggle('active', b.dataset.cat === cat));
  const filtered = posts.filter(p => p.category === cat);
  showResults(`${cat}`, filtered);
}
window.filterByCategory = filterByCategory;

function filterByTag(tag) {
  const filtered = posts.filter(p => p.tags.includes(tag));
  showResults(`#${tag}`, filtered);
}
window.filterByTag = filterByTag;

function showResults(title, filtered) {
  document.getElementById('resultsTitle').textContent =
    `${title} &nbsp;—&nbsp; ${filtered.length} ${filtered.length === 1 ? 'essay' : 'essays'}`.replace('&nbsp;', ' — ');

  const grid = document.getElementById('resultsGrid');

  if (!filtered.length) {
    grid.innerHTML = '<div class="no-results">No essays found.</div>';
  } else {
    grid.innerHTML = filtered.map(p => `
      <div class="result-card" onclick="openPost(${p.id})">
        <img class="rc2-img" src="${p.cover}" alt="${p.title}" loading="lazy" />
        <div class="rc2-cat">${p.category}</div>
        <h3 class="rc2-title">${p.title}</h3>
        <p class="rc2-excerpt">${p.excerpt}</p>
      </div>
    `).join('');
  }

  showPage('page-results');
}

/* ── START ───────────────────────────────────────────────── */
init();
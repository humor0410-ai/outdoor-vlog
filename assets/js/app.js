/* ========================================
   Outdoor Vlog - Main Application
   Data loading, rendering, navigation
   ======================================== */

// Global state
const App = {
  videos: [],
  series: [],
  gear: [],
  currentPage: 'index',
  init: false
};

// ========================================
// Utility Functions
// ========================================

const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days < 1) return '今天';
  if (days < 7) return `${days} 天前`;
  if (days < 30) return `${Math.floor(days / 7)} 週前`;
  if (days < 365) return `${Math.floor(days / 30)} 個月前`;
  return `${Math.floor(days / 365)} 年前`;
}

function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

function throttle(fn, limit) {
  let inThrottle;
  return (...args) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// ========================================
// Data Loading
// ========================================

async function loadData() {
  try {
    const [videosRes, seriesRes, gearRes] = await Promise.all([
      fetch('data/videos.json'),
      fetch('data/series.json'),
      fetch('data/gear.json')
    ]);
    
    App.videos = await videosRes.json();
    App.series = await seriesRes.json();
    App.gear = await gearRes.json();
    
    App.videos = App.videos.videos || App.videos;
    App.series = App.series.series || App.series;
    App.gear = App.gear.gear || App.gear;
    
    return true;
  } catch (error) {
    console.error('Failed to load data:', error);
    showToast('資料載入失敗，請重新整理頁面', 'error');
    return false;
  }
}

// ========================================
// Rendering Functions
// ========================================

function createVideoCard(video) {
  const seriesInfo = App.series.find(s => s.id === video.series);
  const seriesColor = seriesInfo?.color || '#3D5A40';
  const seriesIcon = seriesInfo?.icon || '📹';
  
  return `
    <article class="video-card" role="listitem" data-video-id="${video.id}">
      <div class="video-thumb">
        <img src="${video.thumbnail}" alt="" loading="lazy" width="640" height="360">
        <span class="video-duration">${video.duration}</span>
        <span class="video-series-badge" style="background: ${seriesColor}">${seriesIcon} ${seriesInfo?.title || video.series}</span>
      </div>
      <div class="video-body">
        <h3 class="video-title">
          <a href="video.html?id=${video.id}">${video.title}</a>
        </h3>
        <div class="video-meta">
          <span class="video-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            ${formatNumber(video.views)} 觀看
          </span>
          <span class="video-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            ${formatDate(video.publishedAt)}
          </span>
        </div>
        <p class="video-desc">${video.description.substring(0, 120)}…</p>
        <div class="video-footer">
          <a href="video.html?id=${video.id}" class="video-link">
            觀看影片
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </a>
        </div>
      </div>
    </article>
  `;
}

function createSeriesCard(series) {
  return `
    <article class="series-card" role="listitem" data-series-id="${series.id}">
      <a href="series.html#${series.id}" class="series-link" aria-label="查看 ${series.title} 系列"></a>
      <div class="series-cover">
        <img src="${series.coverImage}" alt="" loading="lazy" width="800" height="500">
        <span class="series-badge">
          <span class="series-icon">${series.icon}</span>
          ${series.title}
        </span>
      </div>
      <div class="series-body">
        <h3 class="series-title">${series.title}</h3>
        <p class="series-desc">${series.description}</p>
        <div class="series-meta">
          <span class="series-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/></svg>
            ${series.videoCount} 支影片
          </span>
          <span class="series-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            每${series.publishDay} 更新
          </span>
          <span class="series-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            ${formatNumber(series.totalViews)} 總觀看
          </span>
        </div>
      </div>
    </article>
  `;
}

function createGearCard(gear) {
  const stars = '★'.repeat(Math.floor(gear.rating)) + '☆'.repeat(5 - Math.floor(gear.rating));
  
  return `
    <article class="gear-card" role="listitem" data-gear-id="${gear.id}">
      <div class="gear-thumb">
        <img src="${gear.image}" alt="${gear.name}" loading="lazy" width="400" height="400">
      </div>
      <div class="gear-body">
        <span class="gear-category">${gear.category}</span>
        <h3 class="gear-name">${gear.name}</h3>
        <div class="gear-rating">
          <div class="stars" aria-label="${gear.rating} 顆星">${stars.split('').map(s => `<span>${s}</span>`).join('')}</div>
          <span class="rating-value">${gear.rating}</span>
          <span class="rating-count">(${gear.relatedVideos?.length || 0} 支影片使用)</span>
        </div>
        <div class="gear-price">${formatNumber(gear.price)} ${gear.currency}</div>
        <a href="gear.html#${gear.id}" class="gear-link">查看詳情</a>
      </div>
    </article>
  `;
}

function createSkeletonVideoCard() {
  return `
    <article class="video-card skeleton skeleton-video-card" aria-hidden="true">
      <div class="skeleton skeleton-video-thumb"></div>
      <div class="skeleton-video-body">
        <div class="skeleton skeleton-title"></div>
        <div class="skeleton skeleton-text"></div>
        <div class="skeleton skeleton-text short"></div>
        <div class="skeleton skeleton-text short"></div>
        <div class="skeleton skeleton-text" style="margin-top: 1rem; height: 36px; width: 100px;"></div>
      </div>
    </article>
  `;
}

function createSkeletonGearCard() {
  return `
    <article class="gear-card skeleton skeleton-gear-card" aria-hidden="true">
      <div class="skeleton skeleton-gear-thumb"></div>
      <div class="skeleton-gear-body">
        <div class="skeleton skeleton-text short"></div>
        <div class="skeleton skeleton-title"></div>
        <div class="skeleton skeleton-text" style="height: 24px; width: 80px;"></div>
        <div class="skeleton skeleton-text" style="margin-top: 1rem; height: 28px; width: 100px;"></div>
      </div>
    </article>
  `;
}

// ========================================
// Page Initialization
// ========================================

function initIndexPage() {
  // Latest videos (first 6)
  const latestContainer = $('#latest-videos');
  if (latestContainer) {
    const latestVideos = App.videos.slice(0, 6);
    latestContainer.innerHTML = latestVideos.map(createVideoCard).join('');
  }
  
  // Series grid
  const seriesContainer = $('#series-grid');
  if (seriesContainer) {
    seriesContainer.innerHTML = App.series.map(createSeriesCard).join('');
  }
  
  // Featured gear (first 4)
  const gearContainer = $('#featured-gear');
  if (gearContainer) {
    const featuredGear = App.gear.slice(0, 4);
    gearContainer.innerHTML = featuredGear.map(createGearCard).join('');
  }
  
  // Animate stats
  animateStats();
}

function initSeriesPage() {
  const container = $('#series-detail');
  if (!container) return;
  
  const hash = window.location.hash.slice(1) || App.series[0]?.id;
  const series = App.series.find(s => s.id === hash);
  const videos = App.videos.filter(v => v.series === hash);
  
  if (!series) {
    container.innerHTML = createEmptyState('找不到系列', '這個系列可能已經移除或不存在');
    return;
  }
  
  container.innerHTML = `
    <header class="series-hero">
      <div class="series-hero-bg">
        <img src="${series.coverImage}" alt="" loading="eager">
      </div>
      <div class="series-hero-overlay"></div>
      <div class="series-hero-content">
        <div class="series-hero-icon">${series.icon}</div>
        <h1 class="series-hero-title">${series.title}</h1>
        <p class="series-hero-desc">${series.description}</p>
        <div class="series-hero-meta">
          <span class="series-hero-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/></svg>
            ${series.videoCount} 支影片
          </span>
          <span class="series-hero-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            每${series.publishDay} 更新
          </span>
          <span class="series-hero-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            ${formatNumber(series.totalViews)} 總觀看
          </span>
        </div>
        <a href="${series.playlistUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-lg series-playlist-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          在 YouTube 觀看完整播放清單
        </a>
      </div>
    </header>
    
    <div class="container">
      <div class="video-list" role="list" aria-label="${series.title} 影片列表">
        ${videos.map((video, index) => `
          <article class="video-list-item" role="listitem" data-video-id="${video.id}">
            <a href="video.html?id=${video.id}" class="video-list-thumb" aria-label="${video.title}">
              <img src="${video.thumbnail}" alt="" loading="lazy" width="320" height="180">
            </a>
            <div class="video-list-info">
              <a href="video.html?id=${video.id}" class="video-list-title">${video.title}</a>
              <div class="video-list-meta">
                <span class="video-list-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  ${formatNumber(video.views)} 觀看
                </span>
                <span class="video-list-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/></svg>
                  ${formatDate(video.publishedAt)}
                </span>
              </div>
            </div>
            <div class="video-list-actions">
              <span class="video-list-duration">${video.duration}</span>
              <a href="video.html?id=${video.id}" class="btn btn-primary btn-sm">觀看</a>
            </div>
          </article>
        `).join('')}
      </div>
      
      ${videos.length === 0 ? createEmptyState('尚無影片', '這個系列還沒有發布影片，敬請期待！') : ''}
    </div>
  `;
}

function initGearPage() {
  const container = $('#gear-grid');
  const detailContainer = $('#gear-detail');
  
  if (container) {
    container.innerHTML = App.gear.map(createGearCard).join('');
  }
  
  // Check for gear detail hash
  const hash = window.location.hash.slice(1);
  if (hash && detailContainer) {
    const gear = App.gear.find(g => g.id === hash);
    if (gear) {
      renderGearDetail(gear, detailContainer);
    }
  }
}

function renderGearDetail(gear, container) {
  const relatedVideos = App.videos.filter(v => gear.relatedVideos?.includes(v.id));
  
  container.innerHTML = `
    <article class="gear-detail" data-gear-id="${gear.id}">
      <div class="gear-gallery">
        <div class="gear-main-image">
          <img src="${gear.image}" alt="${gear.name}" id="gear-main-img" width="800" height="800">
        </div>
        <div class="gear-thumbs">
          ${gear.relatedVideos?.slice(0, 4).map((vid, i) => {
            const video = App.videos.find(v => v.id === vid);
            return video ? `
              <div class="gear-thumb ${i === 0 ? 'active' : ''}" data-src="${gear.image}" role="button" tabindex="0" aria-label="查看圖片 ${i + 1}">
                <img src="${video.thumbnail}" alt="${video.title}" width="160" height="160">
              </div>
            ` : '';
          }).join('')}
        </div>
      </div>
      
      <div class="gear-info">
        <h1>${gear.name}</h1>
        <span class="gear-category-badge">${gear.category}</span>
        
        <div class="gear-rating-large">
          <div class="stars" aria-label="${gear.rating} 顆星">
            ${'★'.repeat(Math.floor(gear.rating)).split('').map(s => `<span>${s}</span>`).join('')}
            ${'☆'.repeat(5 - Math.floor(gear.rating)).split('').map(s => `<span>${s}</span>`).join('')}
          </div>
          <span class="rating-value">${gear.rating}</span>
          <span class="rating-count">基於實測評分</span>
        </div>
        
        <div class="gear-price-large">${formatNumber(gear.price)} ${gear.currency}</div>
        
        <div class="gear-pros-cons">
          <div class="gear-pros">
            <h3><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> 優點</h3>
            <ul>
              ${gear.pros.map(p => `<li>${p}</li>`).join('')}
            </ul>
          </div>
          <div class="gear-cons">
            <h3><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> 缺點</h3>
            <ul>
              ${gear.cons.map(c => `<li>${c}</li>`).join('')}
            </ul>
          </div>
        </div>
        
        <div class="gear-best-for">
          <div class="gear-best-for-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            最適合：${gear.bestFor}
          </div>
        </div>
        
        <div class="gear-buy-links">
          ${Object.entries(gear.buyLinks || {}).map(([store, url]) => `
            <a href="${url}" target="_blank" rel="noopener" class="gear-buy-btn">
              ${store.charAt(0).toUpperCase() + store.slice(1)}
            </a>
          `).join('')}
        </div>
        
        ${relatedVideos.length > 0 ? `
          <div class="gear-related-videos">
            <h3 class="gear-related-title">相關影片</h3>
            <div class="video-list">
              ${relatedVideos.map(video => `
                <article class="video-list-item" role="listitem">
                  <a href="video.html?id=${video.id}" class="video-list-thumb">
                    <img src="${video.thumbnail}" alt="" loading="lazy" width="320" height="180">
                  </a>
                  <div class="video-list-info">
                    <a href="video.html?id=${video.id}" class="video-list-title">${video.title}</a>
                    <div class="video-list-meta">
                      <span class="video-list-meta-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        ${formatNumber(video.views)} 觀看
                      </span>
                    </div>
                  </div>
                  <span class="video-list-duration">${video.duration}</span>
                </article>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </article>
  `;
  
  // Thumb click handler
  $$('.gear-thumb', container).forEach(thumb => {
    thumb.addEventListener('click', () => {
      $$('.gear-thumb', container).forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      $('#gear-main-img').src = thumb.dataset.src;
    });
    thumb.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        thumb.click();
      }
    });
  });
  
  // Scroll to detail
  container.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initVideoPage() {
  const container = $('#video-detail');
  if (!container) return;
  
  const urlParams = new URLSearchParams(window.location.search);
  const videoId = urlParams.get('id');
  
  if (!videoId) {
    container.innerHTML = createErrorState('缺少影片 ID', '請從首頁或系列頁面點選影片觀看');
    return;
  }
  
  const video = App.videos.find(v => v.id === videoId);
  
  if (!video) {
    container.innerHTML = createErrorState('找不到影片', '這支影片可能已經移除或不存在');
    return;
  }
  
  const seriesInfo = App.series.find(s => s.id === video.series);
  const location = video.location;
  const gearItems = (video.gear || []).map(id => App.gear.find(g => g.id === id)).filter(Boolean);
  
  container.innerHTML = `
    <div class="container content-layout">
      <main class="content-main">
        <header class="video-hero">
          <div class="video-hero-bg">
            <img src="${video.thumbnail}" alt="" loading="eager">
          </div>
          <div class="video-hero-overlay"></div>
          <div class="video-hero-content">
            ${seriesInfo ? `
              <span class="video-hero-series" style="background: ${seriesInfo.color}">${seriesInfo.icon} ${seriesInfo.title}</span>
            ` : ''}
            <h1 class="video-hero-title">${video.title}</h1>
            <div class="video-hero-meta">
              <span class="video-hero-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                ${formatNumber(video.views)} 觀看
              </span>
              <span class="video-hero-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/></svg>
                ${formatDate(video.publishedAt)}
              </span>
              <span class="video-hero-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                ${video.duration}
              </span>
            </div>
          </div>
        </header>
        
        <div class="video-player-wrapper">
          <iframe 
            src="https://www.youtube.com/embed/${video.youtubeId}?rel=0" 
            title="${video.title}" 
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
            allowfullscreen>
          </iframe>
        </div>
        
        <section class="content-section" aria-labelledby="desc-title">
          <h2 id="desc-title" class="content-section-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            影片簡介
          </h2>
          <div class="video-description">
            ${video.description.split('\n\n').map(p => `<p>${p}</p>`).join('')}
          </div>
        </section>
        
        ${video.chapters && video.chapters.length > 0 ? `
          <section class="content-section" aria-labelledby="chapters-title">
            <h2 id="chapters-title" class="content-section-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
              章節時間軸
            </h2>
            <div class="chapters-list">
              ${video.chapters.map(chapter => `
                <a href="https://youtu.be/${video.youtubeId}?t=${timeToSeconds(chapter.time)}" target="_blank" rel="noopener" class="chapter-item">
                  <span class="chapter-time">${chapter.time}</span>
                  <span class="chapter-title">${chapter.title}</span>
                  <svg class="chapter-link" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                </a>
              `).join('')}
            </div>
          </section>
        ` : ''}
        
        ${location ? `
          <section class="content-section" aria-labelledby="location-title">
            <h2 id="location-title" class="content-section-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              地點資訊
            </h2>
            <div class="location-card">
              <div class="location-header">
                <div class="location-icon">📍</div>
                <div class="location-info">
                  <h3>${location.name}</h3>
                  <p class="location-address">${location.address}</p>
                </div>
              </div>
              <div class="location-body">
                <div class="location-tags">
                  ${location.tags.map(tag => `<span class="location-tag">${tag}</span>`).join('')}
                </div>
                <div class="location-actions">
                  <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.name)}" target="_blank" rel="noopener" class="location-btn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    Google Maps 導航
                  </a>
                  <a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location.name)}" target="_blank" rel="noopener" class="location-btn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    規劃路線
                  </a>
                </div>
              </div>
            </div>
          </section>
        ` : ''}
        
        ${gearItems.length > 0 ? `
          <section class="content-section" aria-labelledby="gear-title">
            <h2 id="gear-title" class="content-section-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              本影片使用裝備
            </h2>
            <div class="gear-list">
              ${gearItems.map(gear => `
                <a href="gear.html#${gear.id}" class="gear-item">
                  <div class="gear-item-thumb">
                    <img src="${gear.image}" alt="${gear.name}" loading="lazy" width="144" height="144">
                  </div>
                  <div class="gear-item-info">
                    <h4 class="gear-item-name">${gear.name}</h4>
                    <span class="gear-item-category">${gear.category}</span>
                  </div>
                  <span class="gear-item-price">${formatNumber(gear.price)} ${gear.currency}</span>
                  <span class="gear-item-link">查看詳情</span>
                </a>
              `).join('')}
            </div>
          </section>
        ` : ''}
      </main>
      
      <aside class="content-sidebar" aria-label="相關內容">
        ${seriesInfo ? `
          <div class="sidebar-widget">
            <h3 class="sidebar-widget-title">${seriesInfo.icon} ${seriesInfo.title}</h3>
            <nav class="series-nav" aria-label="${seriesInfo.title} 影片列表">
              ${App.videos.filter(v => v.series === seriesInfo.id).map((v, i) => `
                <a href="video.html?id=${v.id}" class="series-nav-item ${v.id === videoId ? 'active' : ''}" ${v.id === videoId ? 'aria-current="page"' : ''}>
                  <span class="series-nav-icon" style="background: ${seriesInfo.color}">${seriesInfo.icon}</span>
                  <div class="series-nav-info">
                    <div class="series-nav-name">${v.title}</div>
                    <div class="series-nav-count">${v.duration} · ${formatNumber(v.views)} 觀看</div>
                  </div>
                </a>
              `).join('')}
            </nav>
          </div>
        ` : ''}
        
        <div class="sidebar-widget">
          <h3 class="sidebar-widget-title">🎬 你可能也喜歡</h3>
          <div class="related-videos">
            ${App.videos
              .filter(v => v.id !== videoId && (v.series === video.series || v.location?.name === location?.name))
              .slice(0, 4)
              .map(v => `
                <a href="video.html?id=${v.id}" class="related-video">
                  <div class="related-video-thumb">
                    <img src="${v.thumbnail}" alt="" loading="lazy" width="192" height="108">
                  </div>
                  <div class="related-video-info">
                    <h4 class="related-video-title">${v.title}</h4>
                    <div class="related-video-meta">${formatDate(v.publishedAt)} · ${v.duration}</div>
                  </div>
                </a>
              `).join('')}
          </div>
        </div>
      </aside>
    </div>
  `;
}

function timeToSeconds(timeStr) {
  const parts = timeStr.split(':').map(Number);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function createEmptyState(title, desc) {
  return `
    <div class="empty-state">
      <div class="empty-state-icon">📭</div>
      <h2 class="empty-state-title">${title}</h2>
      <p class="empty-state-desc">${desc}</p>
      <a href="index.html" class="btn btn-primary">回首頁</a>
    </div>
  `;
}

function createErrorState(title, desc) {
  return `
    <div class="error-state">
      <svg class="error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      <h2 class="error-title">${title}</h2>
      <p class="error-desc">${desc}</p>
      <a href="index.html" class="btn btn-primary">回首頁</a>
    </div>
  `;
}

// ========================================
// Animations
// ========================================

function animateStats() {
  $$('.stat-num[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count);
    const duration = 1500;
    const start = performance.now();
    
    function update(currentTime) {
      const progress = Math.min((currentTime - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(target * eased);
      el.textContent = formatNumber(current);
      
      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = formatNumber(target);
      }
    }
    
    requestAnimationFrame(update);
  });
}

// Intersection Observer for fade-in animations
function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
  
  $$('.video-card, .series-card, .gear-card, .sidebar-widget, .content-section').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });
  
  // Add visible class styles
  const style = document.createElement('style');
  style.textContent = `
    .video-card.visible, .series-card.visible, .gear-card.visible, 
    .sidebar-widget.visible, .content-section.visible {
      opacity: 1 !important;
      transform: translateY(0) !important;
    }
  `;
  document.head.appendChild(style);
}

// ========================================
// Navigation
// ========================================

function initNavigation() {
  const navToggle = $('.nav-toggle');
  const navMenu = $('#nav-menu');
  
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', !expanded);
      navMenu.classList.toggle('open');
    });
    
    // Close on link click
    $$('.nav-link', navMenu).forEach(link => {
      link.addEventListener('click', () => {
        navToggle.setAttribute('aria-expanded', 'false');
        navMenu.classList.remove('open');
      });
    });
    
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!navToggle.contains(e.target) && !navMenu.contains(e.target)) {
        navToggle.setAttribute('aria-expanded', 'false');
        navMenu.classList.remove('open');
      }
    });
  }
  
  // Active nav link based on current page
  const path = window.location.pathname;
  $$('.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href === path || (path === '/' && href === 'index.html') || (path.endsWith(href) && href !== 'index.html')) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    } else {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    }
  });
}

// ========================================
// Newsletter Form
// ========================================

function initNewsletterForm() {
  const form = $('#newsletter-form');
  if (!form) return;
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = $('#email').value.trim();
    if (!email || !email.includes('@')) {
      showToast('請輸入有效的 Email', 'error');
      return;
    }
    
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = '訂閱中…';
    submitBtn.disabled = true;
    
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      if (response.ok) {
        showToast('訂閱成功！歡迎加入冒險行列 🏕️', 'success');
        form.reset();
      } else {
        throw new Error('訂閱失敗');
      }
    } catch (error) {
      // Demo mode - simulate success
      showToast('訂閱成功！(Demo 模式) 🏕️', 'success');
      form.reset();
    } finally {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }
  });
}

// ========================================
// Toast Notifications
// ========================================

function showToast(message, type = 'info') {
  let container = $('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  
  const icons = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
  };
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span class="toast-message">${message}</span>
    <button class="toast-close" aria-label="關閉通知"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
  `;
  
  toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease-out reverse';
    setTimeout(() => toast.remove(), 300);
  }, 5000);
}

// ========================================
// Back to Top
// ========================================

function initBackToTop() {
  const btn = document.createElement('button');
  btn.className = 'back-to-top';
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 15l-6-6-6 6"/>';
  btn.setAttribute('aria-label', '回到頂部');
  document.body.appendChild(btn);
  
  const toggleVisibility = throttle(() => {
    if (window.scrollY > 300) {
      btn.classList.add('visible');
    } else {
      btn.classList.remove('visible');
    }
  }, 100);
  
  window.addEventListener('scroll', toggleVisibility);
  
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ========================================
// Main Initialization
// ========================================

async function initApp() {
  if (App.init) return;
  
  // Show loading skeletons
  const latestContainer = $('#latest-videos');
  const seriesContainer = $('#series-grid');
  const gearContainer = $('#featured-gear');
  
  if (latestContainer) latestContainer.innerHTML = Array(6).fill(createSkeletonVideoCard()).join('');
  if (seriesContainer) seriesContainer.innerHTML = Array(3).fill(createSkeletonVideoCard()).join('');
  if (gearContainer) gearContainer.innerHTML = Array(4).fill(createSkeletonGearCard()).join('');
  
  const loaded = await loadData();
  if (!loaded) return;
  
  App.init = true;
  
  // Page-specific init
  if (document.body.classList.contains('page-index') || pathIs('index.html') || pathIs('/')) {
    initIndexPage();
  } else if (pathIs('series.html')) {
    initSeriesPage();
  } else if (pathIs('gear.html')) {
    initGearPage();
  } else if (pathIs('video.html')) {
    initVideoPage();
  }
  
  // Common init
  initNavigation();
  initNewsletterForm();
  initBackToTop();
  initScrollAnimations();
  
  // Hash change handler for series/gear detail
  window.addEventListener('hashchange', () => {
    if (pathIs('series.html')) initSeriesPage();
    if (pathIs('gear.html')) initGearPage();
  });
}

function pathIs(path) {
  return window.location.pathname.endsWith(path) || 
         (path === '/' && (window.location.pathname === '/' || window.location.pathname.endsWith('index.html')));
}

// Start when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// Export for debugging
window.App = App;
/* ========================================
   Outdoor Vlog - Map Component
   Leaflet-based interactive map for locations
   ======================================== */

const MapModule = {
  map: null,
  markers: [],
  init: false,
  
  // Taiwan bounding box
  taiwanBounds: [
    [21.5, 119.0],  // Southwest
    [25.5, 122.5]   // Northeast
  ],
  
  init() {
    if (this.init || !document.getElementById('map')) return;
    
    // Check if Leaflet is loaded
    if (typeof L === 'undefined') {
      console.warn('Leaflet not loaded, retrying...');
      setTimeout(() => this.init(), 100);
      return;
    }
    
    this.createMap();
    this.addMarkers();
    this.init = true;
  },
  
  createMap() {
    this.map = L.map('map', {
      center: [23.5, 121.0],
      zoom: 7,
      minZoom: 6,
      maxZoom: 18,
      maxBounds: this.taiwanBounds,
      maxBoundsViscosity: 0.8,
      zoomControl: false,
      attributionControl: false
    });
    
    // Add zoom control to top-right
    L.control.zoom({ position: 'topright' }).addTo(this.map);
    
    // Base layer - OpenStreetMap with custom style
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(this.map);
    
    // Add attribution
    this.map.addControl(L.control.attribution({
      position: 'bottomleft',
      prefix: '<a href="https://outdoor-toa.com" target="_blank">OutDoor(Toa)蓁楠不流翰</a>'
    }));
  },
  
  addMarkers() {
    if (!window.App?.videos) return;
    
    const locations = this.getUniqueLocations();
    
    locations.forEach(loc => {
      const marker = this.createMarker(loc);
      marker.addTo(this.map);
      this.markers.push(marker);
    });
    
    // Fit bounds to show all markers
    if (this.markers.length > 0) {
      const group = new L.featureGroup(this.markers);
      this.map.fitBounds(group.getBounds().pad(0.15));
    }
  },
  
  getUniqueLocations() {
    const seen = new Map();
    
    window.App.videos.forEach(video => {
      if (video.location && video.location.lat && video.location.lng) {
        const key = `${video.location.lat},${video.location.lng}`;
        if (!seen.has(key)) {
          seen.set(key, {
            ...video.location,
            videos: []
          });
        }
        seen.get(key).videos.push(video);
      }
    });
    
    return Array.from(seen.values());
  },
  
  createMarker(location) {
    const videoCount = location.videos.length;
    const latestVideo = location.videos[0];
    const seriesInfo = latestVideo ? window.App.series.find(s => s.id === latestVideo.series) : null;
    const seriesColor = seriesInfo?.color || '#3D5A40';
    const seriesIcon = seriesInfo?.icon || '📍';
    
    // Create custom icon
    const iconHtml = `
      <div class="custom-marker" style="--marker-color: ${seriesColor};">
        <span class="marker-icon">${seriesIcon}</span>
        ${videoCount > 1 ? `<span class="marker-count">${videoCount}</span>` : ''}
      </div>
    `;
    
    const icon = L.divIcon({
      html: iconHtml,
      className: 'custom-marker-wrapper',
      iconSize: [44, 44],
      iconAnchor: [22, 44],
      popupAnchor: [0, -40]
    });
    
    const marker = L.marker([location.lat, location.lng], { icon });
    
    // Create popup content
    const popupContent = this.createPopupContent(location);
    marker.bindPopup(popupContent, {
      className: 'custom-popup',
      maxWidth: 320,
      minWidth: 280
    });
    
    // Hover tooltip
    marker.bindTooltip(location.name, {
      permanent: false,
      direction: 'top',
      offset: [0, -20],
      className: 'marker-tooltip'
    });
    
    return marker;
  },
  
  createPopupContent(location) {
    const videos = location.videos.slice(0, 3);
    const hasMore = location.videos.length > 3;
    
    return `
      <div class="map-popup">
        <div class="popup-header">
          <h3 class="popup-title">${location.name}</h3>
          <span class="popup-tag">${location.tags.slice(0, 3).join(' · ')}</span>
        </div>
        <p class="popup-address">📍 ${location.address}</p>
        
        <div class="popup-videos">
          ${videos.map(video => `
            <a href="video.html?id=${video.id}" class="popup-video" data-video-id="${video.id}">
              <img src="${video.thumbnail}" alt="" class="popup-video-thumb" loading="lazy" width="120" height="68">
              <div class="popup-video-info">
                <h4 class="popup-video-title">${video.title}</h4>
                <div class="popup-video-meta">
                  <span>${video.duration}</span>
                  <span>·</span>
                  <span>${formatNumber(video.views)} 觀看</span>
                </div>
              </div>
            </a>
          `).join('')}
          ${hasMore ? `
            <a href="series.html" class="popup-more">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>
              還有 ${location.videos.length - 3} 支影片…
            </a>
          ` : ''}
        </div>
        
        <div class="popup-actions">
          <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.name)}" target="_blank" rel="noopener" class="popup-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            導航
          </a>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location.name)}" target="_blank" rel="noopener" class="popup-btn popup-btn-secondary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            規劃路線
          </a>
        </div>
      </div>
    `;
  },
  
  // Public method to refresh markers (e.g., after data update)
  refresh() {
    this.markers.forEach(m => this.map.removeLayer(m));
    this.markers = [];
    this.addMarkers();
  },
  
  // Focus on specific location
  focusOn(lat, lng, zoom = 14) {
    if (this.map) {
      this.map.setView([lat, lng], zoom, { animate: true });
    }
  }
};

// Helper function (shared with app.js)
function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

// Initialize when map container is visible
function initMapWhenReady() {
  const mapContainer = document.getElementById('map');
  if (!mapContainer) return;
  
  // Check if map is in viewport or page is index
  const isIndexPage = document.body.classList.contains('page-index') || 
                      window.location.pathname.endsWith('index.html') ||
                      window.location.pathname === '/' ||
                      window.location.pathname.endsWith('/outdoor-vlog/');
  
  if (isIndexPage) {
    // Small delay to ensure Leaflet CSS is loaded
    setTimeout(() => MapModule.init(), 100);
  } else {
    // Use IntersectionObserver for lazy initialization
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          MapModule.init();
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '100px' });
    
    observer.observe(mapContainer);
  }
}

// Auto-init when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMapWhenReady);
} else {
  initMapWhenReady();
}

// Export for manual control
window.MapModule = MapModule;

// Add dynamic styles for map markers and popups
const mapStyles = document.createElement('style');
mapStyles.textContent = `
  /* Custom Marker */
  .custom-marker-wrapper {
    background: transparent !important;
    border: none !important;
  }
  
  .custom-marker {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    background: var(--marker-color, #3D5A40);
    border: 3px solid #fff;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 4px 12px rgba(0,0,0,0.25);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  
  .custom-marker-wrapper:hover .custom-marker {
    transform: rotate(-45deg) scale(1.15);
    box-shadow: 0 6px 20px rgba(0,0,0,0.35);
    z-index: 1000;
  }
  
  .marker-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background: #fff;
    border-radius: 50%;
    font-size: 14px;
    transform: rotate(45deg);
    box-shadow: inset 0 1px 3px rgba(0,0,0,0.1);
  }
  
  .marker-count {
    position: absolute;
    top: -4px;
    right: -4px;
    min-width: 18px;
    height: 18px;
    padding: 0 4px;
    background: #fff;
    color: var(--marker-color, #3D5A40);
    font-size: 11px;
    font-weight: 700;
    font-family: var(--font-mono, monospace);
    border-radius: 9999px;
    border: 2px solid var(--marker-color, #3D5A40);
    transform: rotate(45deg);
  }
  
  /* Marker Tooltip */
  .marker-tooltip {
    background: var(--color-ink, #1A1A1A) !important;
    color: #fff !important;
    border: none !important;
    border-radius: var(--radius-md, 8px) !important;
    padding: var(--space-1, 4px) var(--space-3, 12px) !important;
    font-size: var(--fs-sm, 14px) !important;
    font-weight: 500 !important;
    box-shadow: var(--shadow-lg, 0 12px 32px rgba(0,0,0,0.12)) !important;
  }
  
  .marker-tooltip::before {
    border-top-color: var(--color-ink, #1A1A1A) !important;
  }
  
  /* Popup Styles */
  .map-popup {
    padding: 0;
    font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, sans-serif);
  }
  
  .popup-header {
    padding: var(--space-4, 16px) var(--space-4, 16px) var(--space-2, 8px);
    background: linear-gradient(135deg, var(--color-forest, #2D4A3A) 0%, var(--color-forest-light, #3D5A40) 100%);
    color: #fff;
  }
  
  .popup-title {
    font-family: var(--font-hand, cursive);
    font-size: var(--fs-lg, 18px);
    font-weight: 400;
    margin: 0 0 var(--space-1, 4px);
    line-height: 1.3;
  }
  
  .popup-tag {
    display: inline-block;
    font-size: var(--fs-xs, 12px);
    opacity: 0.9;
    padding: 2px 8px;
    background: rgba(255,255,255,0.15);
    border-radius: var(--radius-full, 9999px);
  }
  
  .popup-address {
    padding: var(--space-3, 12px) var(--space-4, 16px);
    margin: 0;
    font-size: var(--fs-sm, 14px);
    color: var(--color-ink-light, #333);
    border-bottom: 1px solid var(--color-sand, #E8DCC8);
  }
  
  .popup-videos {
    padding: var(--space-3, 12px) var(--space-4, 16px);
    max-height: 300px;
    overflow-y: auto;
  }
  
  .popup-video {
    display: flex;
    gap: var(--space-3, 12px);
    padding: var(--space-2, 8px) 0;
    border-bottom: 1px solid var(--color-sand, #E8DCC8);
    text-decoration: none;
    color: inherit;
    transition: opacity 0.2s ease;
  }
  
  .popup-video:last-child {
    border-bottom: none;
  }
  
  .popup-video:hover {
    opacity: 0.7;
  }
  
  .popup-video-thumb {
    width: 96px;
    height: 54px;
    border-radius: var(--radius-sm, 4px);
    object-fit: cover;
    flex-shrink: 0;
  }
  
  .popup-video-info {
    flex: 1;
    min-width: 0;
  }
  
  .popup-video-title {
    margin: 0 0 var(--space-1, 4px);
    font-size: var(--fs-sm, 14px);
    font-weight: 600;
    color: var(--color-ink, #1A1A1A);
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  
  .popup-video-meta {
    display: flex;
    align-items: center;
    gap: var(--space-1, 4px);
    font-size: var(--fs-xs, 12px);
    color: var(--color-ink-muted, #666);
  }
  
  .popup-more {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2, 8px);
    padding: var(--space-3, 12px);
    color: var(--color-forest-light, #3D5A40);
    font-size: var(--fs-sm, 14px);
    font-weight: 500;
    text-decoration: none;
    border-radius: var(--radius-md, 8px);
    background: var(--color-sand-light, #F2EEDB);
    transition: background 0.2s ease;
  }
  
  .popup-more:hover {
    background: var(--color-sand, #E8DCC8);
    text-decoration: none;
  }
  
  .popup-more svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
  }
  
  .popup-actions {
    display: flex;
    gap: var(--space-2, 8px);
    padding: var(--space-3, 12px) var(--space-4, 16px);
    border-top: 1px solid var(--color-sand, #E8DCC8);
    background: var(--color-paper-alt, #F5F0E8);
  }
  
  .popup-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2, 8px);
    padding: var(--space-2, 8px) var(--space-3, 12px);
    font-size: var(--fs-sm, 14px);
    font-weight: 500;
    color: #fff;
    background: var(--color-forest, #2D4A3A);
    border-radius: var(--radius-md, 8px);
    text-decoration: none;
    transition: background 0.2s ease;
  }
  
  .popup-btn:hover {
    background: var(--color-forest-light, #3D5A40);
    color: #fff;
    text-decoration: none;
  }
  
  .popup-btn svg {
    width: 18px;
    height: 18px;
  }
  
  .popup-btn-secondary {
    background: var(--color-white, #fff);
    color: var(--color-forest, #2D4A3A);
    border: 2px solid var(--color-forest, #2D4A3A);
  }
  
  .popup-btn-secondary:hover {
    background: var(--color-forest, #2D4A3A);
    color: #fff;
  }
  
  /* Leaflet popup adjustments */
  .custom-popup .leaflet-popup-content-wrapper {
    border-radius: var(--radius-lg, 16px);
    box-shadow: var(--shadow-xl, 0 24px 48px rgba(0,0,0,0.15));
    padding: 0;
  }
  
  .custom-popup .leaflet-popup-content {
    margin: 0;
    width: auto !important;
  }
  
  .custom-popup .leaflet-popup-tip {
    box-shadow: var(--shadow-md, 0 4px 12px rgba(0,0,0,0.08));
  }
  
  .custom-popup .leaflet-popup-close-button {
    top: 8px;
    right: 8px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--color-white, #fff);
    color: var(--color-ink, #1A1A1A);
    font-size: 18px;
    line-height: 32px;
    box-shadow: var(--shadow-md, 0 4px 12px rgba(0,0,0,0.08));
    transition: background 0.2s ease;
  }
  
  .custom-popup .leaflet-popup-close-button:hover {
    background: var(--color-sand, #E8DCC8);
  }
`;
document.head.appendChild(mapStyles);
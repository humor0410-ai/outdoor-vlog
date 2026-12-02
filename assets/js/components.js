/* ========================================
   Outdoor Vlog - Reusable Components
   Interactive UI components
   ======================================== */

// ========================================
// Mobile Navigation
// ========================================
class MobileNav {
  constructor() {
    this.toggle = document.querySelector('.nav-toggle');
    this.menu = document.querySelector('#nav-menu');
    this.links = this.menu?.querySelectorAll('.nav-link');
    this.isOpen = false;
    this.init();
  }
  
  init() {
    if (!this.toggle || !this.menu) return;
    
    this.toggle.addEventListener('click', () => this.toggleMenu());
    this.links?.forEach(link => link.addEventListener('click', () => this.close()));
    
    // Close on escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
    
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (this.isOpen && !this.toggle.contains(e.target) && !this.menu.contains(e.target)) {
        this.close();
      }
    });
    
    // Handle resize
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && this.isOpen) this.close();
    });
  }
  
  toggleMenu() {
    this.isOpen = !this.isOpen;
    this.toggle.setAttribute('aria-expanded', this.isOpen);
    this.menu.classList.toggle('open', this.isOpen);
    document.body.style.overflow = this.isOpen ? 'hidden' : '';
  }
  
  close() {
    this.isOpen = false;
    this.toggle.setAttribute('aria-expanded', 'false');
    this.menu.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// ========================================
// Video Card Interactions
// ========================================
class VideoCard {
  static init() {
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.video-card');
      if (!card) return;
      
      const link = card.querySelector('.video-link, .video-title a, .video-thumb');
      if (link && e.target !== link && !link.contains(e.target)) {
        // Card clicked but not on a link - navigate to video
        const videoLink = card.querySelector('.video-title a, .video-link');
        if (videoLink) {
          window.location.href = videoLink.href;
        }
      }
    });
    
    // Keyboard support
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('.video-card');
        if (card && !e.target.closest('a, button')) {
          e.preventDefault();
          const link = card.querySelector('.video-title a, .video-link');
          if (link) link.click();
        }
      }
    });
  }
}

// ========================================
// Series Card Interactions
// ========================================
class SeriesCard {
  static init() {
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.series-card');
      if (!card) return;
      
      const link = card.querySelector('.series-link');
      if (link && e.target !== link) {
        // Card clicked - navigate to series
        window.location.href = link.href;
      }
    });
    
    // Keyboard support
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.series-card')) {
        const link = e.target.closest('.series-card').querySelector('.series-link');
        if (link) link.click();
      }
    });
  }
}

// ========================================
// Gear Card Interactions
// ========================================
class GearCard {
  static init() {
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.gear-card');
      if (!card) return;
      
      const link = card.querySelector('.gear-link');
      if (link && e.target !== link && !link.contains(e.target)) {
        window.location.href = link.href;
      }
    });
    
    // Keyboard support
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.gear-card')) {
        const link = e.target.closest('.gear-card').querySelector('.gear-link');
        if (link) link.click();
      }
    });
  }
}

// ========================================
// Smooth Scroll for Anchor Links
// ========================================
class SmoothScroll {
  static init() {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      
      const href = link.getAttribute('href');
      if (href === '#') return;
      
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const headerHeight = document.querySelector('.site-header')?.offsetHeight || 72;
        const targetPosition = target.getBoundingClientRect().top + window.scrollY - headerHeight - 20;
        
        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
        
        // Update URL without scrolling
        history.pushState(null, '', href);
        
        // Focus for accessibility
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  }
}

// ========================================
// Lazy Loading Images
// ========================================
class LazyImages {
  static init() {
    if (!('IntersectionObserver' in window)) {
      // Fallback for older browsers
      document.querySelectorAll('img[loading="lazy"]').forEach(img => {
        img.loading = 'eager';
      });
      return;
    }
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          img.classList.add('loaded');
          observer.unobserve(img);
        }
      });
    }, { rootMargin: '100px', threshold: 0.01 });
    
    document.querySelectorAll('img[loading="lazy"]').forEach(img => {
      observer.observe(img);
    });
  }
}

// ========================================
// Counter Animation
// ========================================
class CounterAnimation {
  static animate(element, target, duration = 1500) {
    const start = performance.now();
    const formatNumber = (num) => {
      if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
      if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
      return num.toString();
    };
    
    function update(currentTime) {
      const progress = Math.min((currentTime - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const current = Math.floor(target * eased);
      element.textContent = formatNumber(current);
      
      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        element.textContent = formatNumber(target);
      }
    }
    
    requestAnimationFrame(update);
  }
  
  static init() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const target = parseInt(entry.target.dataset.count);
          if (!isNaN(target)) {
            this.animate(entry.target, target);
            observer.unobserve(entry.target);
          }
        }
      });
    }, { threshold: 0.5 });
    
    document.querySelectorAll('.stat-num[data-count]').forEach(el => {
      observer.observe(el);
    });
  }
}

// ========================================
// Scroll Reveal Animation
// ========================================
class ScrollReveal {
  static init() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('revealed'));
      return;
    }
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    
    document.querySelectorAll('[data-reveal]').forEach(el => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(20px)';
      el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
      observer.observe(el);
    });
    
    // Add revealed styles
    const style = document.createElement('style');
    style.textContent = `
      [data-reveal].revealed {
        opacity: 1 !important;
        transform: translateY(0) !important;
      }
      
      [data-reveal="stagger"] > * {
        opacity: 0;
        transform: translateY(20px);
        transition: opacity 0.5s ease, transform 0.5s ease;
      }
      
      [data-reveal="stagger"].revealed > * {
        opacity: 1;
        transform: translateY(0);
      }
      
      [data-reveal="stagger"].revealed > *:nth-child(1) { transition-delay: 0ms; }
      [data-reveal="stagger"].revealed > *:nth-child(2) { transition-delay: 100ms; }
      [data-reveal="stagger"].revealed > *:nth-child(3) { transition-delay: 200ms; }
      [data-reveal="stagger"].revealed > *:nth-child(4) { transition-delay: 300ms; }
      [data-reveal="stagger"].revealed > *:nth-child(5) { transition-delay: 400ms; }
      [data-reveal="stagger"].revealed > *:nth-child(6) { transition-delay: 500ms; }
    `;
    document.head.appendChild(style);
  }
}

// ========================================
// Form Enhancements
// ========================================
class FormEnhance {
  static init() {
    // Floating labels
    document.querySelectorAll('.form-group').forEach(group => {
      const input = group.querySelector('input, textarea, select');
      const label = group.querySelector('label');
      
      if (!input || !label) return;
      
      const updateLabel = () => {
        group.classList.toggle('has-value', input.value.trim() !== '');
      };
      
      input.addEventListener('input', updateLabel);
      input.addEventListener('blur', updateLabel);
      updateLabel(); // Initial check
    });
    
    // Input validation feedback
    document.querySelectorAll('form').forEach(form => {
      form.addEventListener('submit', (e) => {
        let hasError = false;
        
        form.querySelectorAll('[required]').forEach(input => {
          if (!input.value.trim()) {
            hasError = true;
            input.classList.add('error');
            
            const removeError = () => input.classList.remove('error');
            input.addEventListener('input', removeError, { once: true });
          }
        });
        
        if (hasError) {
          e.preventDefault();
          const firstError = form.querySelector('.error');
          firstError?.focus();
        }
      });
    });
  }
}

// ========================================
// Copy to Clipboard
// ========================================
class CopyToClipboard {
  static init() {
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-copy]');
      if (!btn) return;
      
      e.preventDefault();
      const text = btn.dataset.copy;
      
      try {
        await navigator.clipboard.writeText(text);
        btn.dataset.originalTitle = btn.title;
        btn.title = '已複製！';
        btn.classList.add('copied');
        
        setTimeout(() => {
          btn.title = btn.dataset.originalTitle || '';
          btn.classList.remove('copied');
        }, 2000);
      } catch (err) {
        console.error('Copy failed:', err);
        btn.title = '複製失敗';
      }
    });
  }
}

// ========================================
// Share Button
// ========================================
class ShareButton {
  static init() {
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-share]');
      if (!btn) return;
      
      e.preventDefault();
      
      const data = {
        title: btn.dataset.shareTitle || document.title,
        text: btn.dataset.shareText || '',
        url: btn.dataset.shareUrl || window.location.href
      };
      
      if (navigator.share) {
        try {
          await navigator.share(data);
        } catch (err) {
          if (err.name !== 'AbortError') {
            this.fallbackShare(data);
          }
        }
      } else {
        this.fallbackShare(data);
      }
    });
  }
  
  static fallbackShare(data) {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(data.title)}&url=${encodeURIComponent(data.url)}`;
    window.open(url, '_blank', 'width=550,height=420');
  }
}

// ========================================
// Theme Toggle (for future dark mode)
// ========================================
class ThemeToggle {
  static init() {
    const toggle = document.querySelector('[data-theme-toggle]');
    if (!toggle) return;
    
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
    const savedTheme = localStorage.getItem('theme');
    
    const applyTheme = (theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('theme', theme);
      toggle.setAttribute('aria-label', theme === 'dark' ? '切換到淺色模式' : '切換到深色模式');
    };
    
    // Initial theme
    if (savedTheme) {
      applyTheme(savedTheme);
    } else if (prefersDark.matches) {
      applyTheme('dark');
    }
    
    toggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
    
    prefersDark.addEventListener('change', (e) => {
      if (!localStorage.getItem('theme')) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    });
  }
}

// ========================================
// Reading Progress Bar
// ========================================
class ReadingProgress {
  static init() {
    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuenow', '0');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    document.body.appendChild(bar);
    
    const style = document.createElement('style');
    style.textContent = `
      .reading-progress {
        position: fixed;
        top: 0;
        left: 0;
        height: 3px;
        background: var(--color-forest, #2D4A3A);
        transform-origin: left;
        transform: scaleX(0);
        z-index: 9999;
        transition: transform 0.1s linear;
      }
    `;
    document.head.appendChild(style);
    
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? scrollTop / docHeight : 0;
      bar.style.transform = `scaleX(${progress})`;
      bar.setAttribute('aria-valuenow', Math.round(progress * 100));
    };
    
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
}

// ========================================
// Keyboard Navigation Helpers
// ========================================
class KeyboardNav {
  static init() {
    // Trap focus in modals
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      
      const modal = document.querySelector('[role="dialog"]:not([hidden])');
      if (!modal) return;
      
      const focusable = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
    
    // Skip link focus
    document.addEventListener('click', (e) => {
      const skipLink = e.target.closest('.skip-link');
      if (skipLink) {
        const target = document.querySelector(skipLink.getAttribute('href'));
        if (target) {
          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      }
    });
  }
}

// ========================================
// Initialize All Components
// ========================================
function initComponents() {
  new MobileNav();
  VideoCard.init();
  SeriesCard.init();
  GearCard.init();
  SmoothScroll.init();
  LazyImages.init();
  CounterAnimation.init();
  ScrollReveal.init();
  FormEnhance.init();
  CopyToClipboard.init();
  ShareButton.init();
  ThemeToggle.init();
  ReadingProgress.init();
  KeyboardNav.init();
}

// Auto-init
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initComponents);
} else {
  initComponents();
}

// Export for manual use
window.Components = {
  MobileNav,
  VideoCard,
  SeriesCard,
  GearCard,
  SmoothScroll,
  LazyImages,
  CounterAnimation,
  ScrollReveal,
  FormEnhance,
  CopyToClipboard,
  ShareButton,
  ThemeToggle,
  ReadingProgress,
  KeyboardNav
};
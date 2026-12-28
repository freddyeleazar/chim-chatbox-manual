(function () {
  'use strict';

  // Mobile navigation
  const body = document.body;
  const menuBtn = document.querySelector('.menu-btn');
  const overlay = document.querySelector('.sidebar-overlay');
  const sidebar = document.querySelector('.sidebar');
  const closeNav = () => {
    body.classList.remove('nav-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  };
  const openNav = () => {
    body.classList.add('nav-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
  };

  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      body.classList.contains('nav-open') ? closeNav() : openNav();
    });
  }
  if (overlay) overlay.addEventListener('click', closeNav);
  if (sidebar) {
    sidebar.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeNav();
    });
  }

  // Make wide tables readable on mobile by adding headers as labels
  document.querySelectorAll('table').forEach((table) => {
    const headers = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent.trim());
    if (!headers.length) return;
    table.querySelectorAll('tbody tr').forEach((tr) => {
      Array.from(tr.children).forEach((td, i) => {
        if (headers[i]) td.setAttribute('data-label', headers[i]);
      });
    });
  });

  // Figures: zoom hint, keyboard access and lazy loading support
  document.querySelectorAll('figure img').forEach((img) => {
    const figure = img.closest('figure');
    if (!figure.querySelector('.zoom-hint')) {
      const hint = document.createElement('span');
      hint.className = 'zoom-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '🔍 Ampliar';
      (figure.querySelector('figcaption') || figure).appendChild(hint);
    }
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Ampliar imagen: ' + (img.alt || 'figura del manual'));
  });

  // Scrollspy
  const navLinks = Array.from(document.querySelectorAll('.sidebar .nav a[href^="#"]'));
  const targets = navLinks.map((a) => {
    const id = a.getAttribute('href').slice(1);
    const el = document.getElementById(id);
    return el ? { a, el } : null;
  }).filter(Boolean);

  let ticking = false;
  let lastActiveLink = null;
  function updateActive() {
    const marker = window.scrollY + window.innerHeight * 0.32;
    let best = null;
    for (const item of targets) {
      const top = item.el.getBoundingClientRect().top + window.scrollY;
      if (top <= marker) best = item;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && targets.length) {
      best = targets[targets.length - 1];
    }
    navLinks.forEach((a) => {
      a.classList.remove('active');
      a.removeAttribute('aria-current');
    });
    if (best) {
      best.a.classList.add('active');
      best.a.setAttribute('aria-current', 'location');
      if (best.a !== lastActiveLink) {
        lastActiveLink = best.a;
        const side = best.a.closest('.sidebar');
        if (side) {
          const sr = side.getBoundingClientRect();
          const ar = best.a.getBoundingClientRect();
          if (ar.top < sr.top + 12) side.scrollTop -= (sr.top + 12 - ar.top);
          else if (ar.bottom > sr.bottom - 12) side.scrollTop += (ar.bottom - (sr.bottom - 12));
        }
      }
    }
    const topBtn = document.querySelector('.to-top');
    if (topBtn) topBtn.classList.toggle('show', window.scrollY > 620);
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateActive);
    }
  }, { passive: true });
  window.addEventListener('resize', updateActive);
  updateActive();

  // Copy buttons in examples
  function showCopied(btn) {
    if (btn.dataset.copied === '1') return;
    btn.dataset.copied = '1';
    const old = btn.textContent;
    btn.textContent = 'Copiado';
    btn.classList.add('copied');
    setTimeout(() => {
      btn.textContent = old;
      btn.classList.remove('copied');
      delete btn.dataset.copied;
    }, 1400);
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_e) { return false; }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.copy-btn');
    if (!btn) return;
    const example = btn.closest('.example');
    const say = example ? example.querySelector('.say') : null;
    const text = (btn.dataset.copy || (say ? say.textContent.trim() : ''));
    if (!text) return;
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      if (ok) showCopied(btn);
    };
    if (navigator.clipboard && window.isSecureContext) {
      Promise.race([
        navigator.clipboard.writeText(text).then(() => true).catch(() => false),
        new Promise((resolve) => setTimeout(() => resolve(false), 600))
      ]).then((ok) => {
        if (ok) done(true);
        else done(fallbackCopy(text));
      });
    } else {
      done(fallbackCopy(text));
    }
  });

  // Lightbox for figures
  let lightbox = document.querySelector('.lightbox');
  if (!lightbox) {
    lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', 'Imagen ampliada');
    lightbox.innerHTML = '<button class="lightbox-close" type="button" aria-label="Cerrar imagen">×</button><img alt="">';
    document.body.appendChild(lightbox);
  }
  const lightboxImg = lightbox.querySelector('img');
  const lightboxClose = lightbox.querySelector('.lightbox-close');
  let lastFocus = null;
  const openLightbox = (img) => {
    lastFocus = document.activeElement;
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt || '';
    lightbox.classList.add('open');
    body.classList.add('lightbox-open');
    lightboxClose.focus();
  };
  const closeLightbox = () => {
    if (!lightbox.classList.contains('open')) return;
    lightbox.classList.remove('open');
    body.classList.remove('lightbox-open');
    lightboxImg.src = '';
    lightboxImg.alt = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  };
  lightboxClose.addEventListener('click', (e) => {
    e.stopPropagation();
    closeLightbox();
  });
  lightbox.addEventListener('click', () => closeLightbox());
  document.addEventListener('click', (e) => {
    const img = e.target.closest('figure img');
    if (!img) return;
    openLightbox(img);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lightbox.classList.contains('open')) closeLightbox();
      closeNav();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('figure img')) {
      e.preventDefault();
      openLightbox(e.target);
    }
  });

  // Back to top
  const topBtn = document.querySelector('.to-top');
  if (topBtn) topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();

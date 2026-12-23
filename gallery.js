/* EDOU / GALLERY 002 - one photograph per page, full-image viewing. */
(() => {
  'use strict';

  let currentGallery = null;
  let lastFocused = null;

  const lightbox = document.createElement('div');
  lightbox.className = 'edou-lightbox';
  lightbox.hidden = true;
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Full project photograph');
  lightbox.innerHTML = `
    <div class="edou-lightbox-head">
      <span class="edou-lightbox-title"></span>
      <span class="edou-lightbox-count"></span>
      <button class="edou-lightbox-close" type="button" aria-label="Close full image">CLOSE ×</button>
    </div>
    <button class="edou-lightbox-prev" type="button" aria-label="Previous full image">←</button>
    <img class="edou-lightbox-image" alt="">
    <button class="edou-lightbox-next" type="button" aria-label="Next full image">→</button>
    <p class="edou-lightbox-caption"></p>
  `;
  document.body.appendChild(lightbox);
  const fullImage = lightbox.querySelector('.edou-lightbox-image');
  const fullCount = lightbox.querySelector('.edou-lightbox-count');
  const fullCaption = lightbox.querySelector('.edou-lightbox-caption');
  const fullTitle = lightbox.querySelector('.edou-lightbox-title');
  const closeButton = lightbox.querySelector('.edou-lightbox-close');
  const fullPrev = lightbox.querySelector('.edou-lightbox-prev');
  const fullNext = lightbox.querySelector('.edou-lightbox-next');

  function normalizeImage(item, index, title) {
    const record = typeof item === 'string' ? { src: item } : (item || {});
    const src = typeof record.src === 'string' ? record.src.trim() : '';
    if (!src || !(/^(\/|https?:\/\/)/i.test(src))) return null;
    return {
      src,
      alt: typeof record.alt === 'string' && record.alt.trim() ? record.alt.trim() : `${title}, image ${index + 1}`,
      fit: record.fit === 'cover' ? 'cover' : 'contain',
      position: ['center','top','bottom','left','right'].includes(record.position) ? record.position : 'center'
    };
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    fullImage.removeAttribute('src');
    document.body.classList.remove('edou-lightbox-active');
    if (lastFocused && lastFocused.isConnected) lastFocused.focus({ preventScroll: true });
    lastFocused = null;
  }

  function changePage(delta) {
    if (!currentGallery || !currentGallery.entries.length) return;
    const next = currentGallery.index + delta;
    if (next < 0 || next >= currentGallery.entries.length) return;
    currentGallery.show(next);
  }

  function updateLightbox() {
    if (!currentGallery || lightbox.hidden) return;
    const { entries, index, title } = currentGallery;
    const item = entries[index];
    if (!item) return closeLightbox();
    fullImage.src = item.src;
    fullImage.alt = item.alt;
    fullCount.textContent = `${String(index + 1).padStart(2,'0')} / ${String(entries.length).padStart(2,'0')}`;
    fullTitle.textContent = title;
    fullCaption.textContent = item.alt;
    fullPrev.disabled = index === 0;
    fullNext.disabled = index === entries.length - 1;
  }

  function openLightbox() {
    if (!currentGallery || !currentGallery.entries.length) return;
    lastFocused = document.activeElement;
    lightbox.hidden = false;
    document.body.classList.add('edou-lightbox-active');
    updateLightbox();
    closeButton.focus({ preventScroll: true });
  }

  closeButton.addEventListener('click', closeLightbox);
  fullPrev.addEventListener('click', () => changePage(-1));
  fullNext.addEventListener('click', () => changePage(1));
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) closeLightbox();
  });

  // Capture before the existing Atlas keyboard handler, which navigates projects.
  document.addEventListener('keydown', event => {
    if (!lightbox.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); closeLightbox();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); event.stopImmediatePropagation();
        changePage(event.key === 'ArrowRight' ? 1 : -1);
      } else if (event.key === 'Tab') {
        const available = [closeButton, fullPrev, fullNext].filter(el => !el.disabled);
        const first = available[0], last = available[available.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    const detail = document.getElementById('atlas-detail');
    if (!detail || detail.hidden || !currentGallery || currentGallery.entries.length < 2) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
    event.preventDefault(); event.stopImmediatePropagation();
    changePage(event.key === 'ArrowRight' ? 1 : -1);
  }, true);

  function render(container, project, options = {}) {
    closeLightbox();
    container.replaceChildren();
    const title = String(project.title || 'Project');
    const entries = (Array.isArray(project.images) ? project.images : [])
      .map((item, i) => normalizeImage(item, i, title))
      .filter(Boolean);

    if (!entries.length) {
      currentGallery = null;
      if (typeof options.fallback === 'function') container.appendChild(options.fallback());
      return;
    }

    const viewer = document.createElement('section');
    viewer.className = 'edou-gallery-viewer';
    viewer.setAttribute('aria-label', `${title} image gallery`);
    viewer.innerHTML = `
      <button class="edou-gallery-image-button" type="button" aria-label="View full photograph">
        <img class="edou-gallery-image" alt="">
        <span class="edou-gallery-zoom">EXPAND IMAGE ↗</span>
      </button>
      <div class="edou-gallery-controls">
        <button class="edou-gallery-prev" type="button" aria-label="Previous photograph">← PREVIOUS</button>
        <span class="edou-gallery-page" aria-live="polite"></span>
        <button class="edou-gallery-next" type="button" aria-label="Next photograph">NEXT →</button>
      </div>
      <div class="edou-gallery-thumbs" aria-label="Choose a photograph"></div>
      <p class="edou-gallery-caption"></p>
    `;
    container.appendChild(viewer);
    const imageButton = viewer.querySelector('.edou-gallery-image-button');
    const image = viewer.querySelector('.edou-gallery-image');
    const page = viewer.querySelector('.edou-gallery-page');
    const prev = viewer.querySelector('.edou-gallery-prev');
    const next = viewer.querySelector('.edou-gallery-next');
    const thumbs = viewer.querySelector('.edou-gallery-thumbs');
    const caption = viewer.querySelector('.edou-gallery-caption');

    const buttons = entries.map((entry, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'edou-gallery-thumb';
      button.setAttribute('aria-label', `Show image ${i + 1} of ${entries.length}`);
      const thumb = document.createElement('img');
      thumb.src = entry.src;
      thumb.alt = '';
      thumb.loading = i < 5 ? 'eager' : 'lazy';
      button.appendChild(thumb);
      button.addEventListener('click', () => currentGallery?.show(i));
      thumbs.appendChild(button);
      return button;
    });

    const gallery = {
      title, entries, index: 0,
      show(i) {
        if (currentGallery !== gallery) return;
        gallery.index = Math.max(0, Math.min(entries.length - 1, i));
        const entry = entries[gallery.index];
        image.style.objectFit = entry.fit;
        image.style.objectPosition = entry.position;
        image.alt = entry.alt;
        image.src = entry.src;
        imageButton.setAttribute('aria-label', `View full image ${gallery.index + 1} of ${entries.length}: ${entry.alt}`);
        page.textContent = `IMAGE ${String(gallery.index + 1).padStart(2,'0')} / ${String(entries.length).padStart(2,'0')}`;
        caption.textContent = entry.alt;
        prev.disabled = gallery.index === 0;
        next.disabled = gallery.index === entries.length - 1;
        buttons.forEach((btn, j) => {
          btn.classList.toggle('is-active', j === gallery.index);
          btn.setAttribute('aria-pressed', String(j === gallery.index));
        });
        // Keep the thumbnail strip in view without vertically scrolling the page.
        const activeThumb = buttons[gallery.index];
        if (activeThumb) thumbs.scrollLeft = Math.max(0, activeThumb.offsetLeft - thumbs.offsetLeft - (thumbs.clientWidth - activeThumb.clientWidth) / 2);
        updateLightbox();
      }
    };
    currentGallery = gallery;
    image.addEventListener('error', () => {
      // Make a broken image visible as an error, not a silent empty frame.
      imageButton.classList.add('is-error');
      caption.textContent = `IMAGE COULD NOT LOAD / ${image.getAttribute('src') || ''}`;
    });
    image.addEventListener('load', () => imageButton.classList.remove('is-error'));
    imageButton.addEventListener('click', openLightbox);
    prev.addEventListener('click', () => changePage(-1));
    next.addEventListener('click', () => changePage(1));
    gallery.show(0);
  }

  window.EDOU_Gallery = { render, closeLightbox };
})();

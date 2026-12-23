/* EDOU / Decap project catalog preview, including unsaved image assets. */
(() => {
  if (!window.CMS || !window.createClass || !window.h) return;

  const h = window.h;
  const EDOUPreview = window.createClass({
    getInitialState() { return { project: 0, image: 0 }; },
    render() {
      const source = this.props.entry.getIn(['data', 'projects']);
      const list = source && typeof source.toJS === 'function' ? source.toJS() : (source || []);
      if (!Array.isArray(list) || !list.length) {
        return h('div', { className: 'edou-cms-preview' }, 'Add a project to begin previewing its gallery.');
      }
      const index = Math.max(0, Math.min(list.length - 1, this.state.project));
      const project = list[index] || {};
      const photos = (Array.isArray(project.images) ? project.images : [])
        .map((item, i) => typeof item === 'string' ? { src: item, alt: `${project.title || 'Project'} image ${i + 1}` } : item)
        .filter(item => item && typeof item.src === 'string' && item.src.trim());
      const active = Math.max(0, Math.min(photos.length - 1, this.state.image));
      const item = photos[active] || null;
      let src = '';
      if (item) {
        try {
          const proxy = this.props.getAsset(item.src);
          src = proxy && typeof proxy.toString === 'function' ? proxy.toString() : item.src;
        } catch { src = item.src; }
      }
      return h('div', { className: 'edou-cms-preview' },
        h('p', { className: 'edou-cms-kicker' }, 'EDOU STUDIO / LIVE GALLERY PREVIEW'),
        h('label', { className: 'edou-cms-picker-label' }, 'PREVIEW PROJECT',
          h('select', {
            className: 'edou-cms-picker', value: String(index),
            onChange: e => this.setState({ project: Number(e.target.value), image: 0 })
          }, list.map((p,i) => h('option', { key: i, value: String(i) }, p.title || `Project ${i + 1}`)))
        ),
        h('p', { className: 'edou-cms-meta' }, `${project.category || 'PROJECT'} / ${project.year || ''}`),
        h('h1', { className: 'edou-cms-title' }, project.title || 'Untitled project'),
        h('p', { className: 'edou-cms-description' }, project.description || ''),
        item
          ? h('div', { className: 'edou-cms-stage' },
              h('img', {
                src, alt: item.alt || `${project.title || 'Project'} image ${active + 1}`,
                style: { objectFit: item.fit === 'cover' ? 'cover' : 'contain', objectPosition: item.position || 'center' }
              }),
              h('span', { className: 'edou-cms-expand-note' }, 'On the published site: click to see the complete photo ↗')
            )
          : h('div', { className: 'edou-cms-stage edou-cms-empty' }, 'Add photographs to the Gallery images field.'),
        h('div', { className: 'edou-cms-pagination' },
          h('button', { type:'button', disabled: active === 0, onClick: () => this.setState({ image: active - 1 }) }, '← PREVIOUS'),
          h('span', {}, `IMAGE ${item ? active + 1 : 0} / ${photos.length}`),
          h('button', { type:'button', disabled: active === photos.length - 1 || !photos.length, onClick: () => this.setState({ image: active + 1 }) }, 'NEXT →')
        ),
        h('div', { className: 'edou-cms-thumbnails' }, photos.map((p,i) => {
          let imageURL = p.src;
          try { imageURL = this.props.getAsset(p.src).toString(); } catch { /* use original */ }
          return h('button', {
            type: 'button', key: i, className: 'edou-cms-thumb' + (i === active ? ' selected' : ''),
            onClick: () => this.setState({ image: i }), 'aria-label': `Preview image ${i + 1}`
          }, h('img', { src: imageURL, alt: '' }));
        })),
        h('p', { className: 'edou-cms-hint' }, 'FIT ENTIRE IMAGE keeps the whole work visible. CROP TO FILL trims the edges in the gallery frame, but the full-screen image stays uncropped. Reorder images in the editor to change their page order.')
      );
    }
  });

  window.CMS.registerPreviewStyle('/@dmjn/preview.css');
  // File collection preview name is the individual file name: "projects".
  window.CMS.registerPreviewTemplate('projects', EDOUPreview);
})();

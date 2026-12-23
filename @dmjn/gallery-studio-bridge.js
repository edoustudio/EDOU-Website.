/* EDOU / Decap custom widget for the Adaptive Gallery Studio.
   Decap owns GitHub publishing. This widget never stores authentication tokens. */
(() => {
  'use strict';
  const CMS = window.CMS;
  if (!CMS || typeof window.createClass !== 'function' || typeof window.h !== 'function') {
    console.error('EDOU Gallery Studio: Decap custom widget API unavailable.');
    return;
  }
  const h = window.h;
  const P = '/@dmjn/gallery-studio/';
  let sequence = 0;
  const toPlain = value => value && typeof value.toJS === 'function' ? value.toJS() : value;
  const pathsFrom = v => {
    const plain = toPlain(v);
    return (Array.isArray(plain) ? plain : [plain]).filter(x => typeof x === 'string' && x.trim());
  };
  const GalleryControl = window.createClass({
    getInitialState() {
      this.mediaId = `edou-gallery-picker-${++sequence}`;
      this.mediaRequest = null;
      this.lastMediaValue = null;
      return { open: false };
    },
    componentDidMount() {
      this.receive = this.onStudioMessage.bind(this);
      window.addEventListener('message', this.receive);
    },
    componentWillUnmount() {
      window.removeEventListener('message', this.receive);
      if (typeof this.props.onRemoveMediaControl === 'function') {
        this.props.onRemoveMediaControl(this.mediaId);
      }
    },
    componentDidUpdate() {
      // Native Decap media picker passes selected paths through mediaPaths.
      const mediaPaths = this.props.mediaPaths;
      const selected = mediaPaths && typeof mediaPaths.get === 'function' ? mediaPaths.get(this.mediaId) : null;
      if (selected && this.mediaRequest) {
        const paths = pathsFrom(selected);
        const key = JSON.stringify(paths);
        if (paths.length && key !== this.lastMediaValue) {
          const requested = this.mediaRequest;
          this.mediaRequest = null;
          this.lastMediaValue = key;
          const previews = this.makePreviews(paths);
          this.send('EDOU_GALLERY_MEDIA_PICKED', {paths,previews,target:requested.target});
          if (typeof this.props.onRemoveInsertedMedia === 'function') {
            this.props.onRemoveInsertedMedia(this.mediaId);
          }
        }
      }
    },
    getPages() {
      const v = toPlain(this.props.value);
      return Array.isArray(v) ? v : [];
    },
    makePreviews(paths) {
      const map = {};
      if (typeof this.props.getAsset === 'function') {
        for (const path of paths) {
          try {
            const a = this.props.getAsset(path, this.props.field);
            if (a && a.url) map[path] = String(a.url);
          } catch (e) { /* preview falls back to public URL */ }
        }
      }
      return map;
    },
    send(type, body={}) {
      const w = this.iframe && this.iframe.contentWindow;
      if (w) w.postMessage({type, ...body}, location.origin);
    },
    sendInitial() {
      const pages = this.getPages();
      const images = [];
      for (const p of pages) {
        for (const item of (Array.isArray(p?.items) ? p.items : [])) {
          if (item && typeof item.src === 'string' && item.src) images.push({src:item.src,alt:item.alt||''});
        }
      }
      const paths = [...new Set(images.map(x => x.src))];
      const previews=this.makePreviews(paths);
      this.send('EDOU_GALLERY_INIT',{
        title: 'PROJECT GALLERY',
        description: 'Arrange images, crop and preview before publishing.',
        category: 'EDOU / PROJECT',
        year: '',
        pages,images,previews
      });
    },
    onStudioMessage(event) {
      if (event.origin !== location.origin || !this.iframe || event.source !== this.iframe.contentWindow || !event.data) return;
      const msg=event.data;
      if (msg.type === 'EDOU_GALLERY_READY') this.sendInitial();
      if (msg.type === 'EDOU_GALLERY_CHANGE' && Array.isArray(msg.pages)) {
        const current=JSON.stringify(this.getPages());
        const next=JSON.stringify(msg.pages);
        if (next !== current) this.props.onChange(msg.pages);
      }
      if (msg.type === 'EDOU_GALLERY_REQUEST_MEDIA') this.openMediaPicker(msg.target || null);
    },
    openMediaPicker(target) {
      this.mediaRequest={target};
      this.lastMediaValue=null;
      if (typeof this.props.onOpenMediaLibrary === 'function') {
        this.props.onOpenMediaLibrary({
          controlID:this.mediaId,
          forImage:true,
          allowMultiple:true,
          value:[],
          field:this.props.field,
          config:this.props.field?.getIn?.(['media_library','config'])
        });
      } else {
        // Built-in media upload is still available through Decap's Media tab.
        // This fallback accepts an already uploaded image URL only.
        const src = window.prompt('Paste an image URL from the Decap Media library, such as /images/uploads/photo.jpg');
        if (src && (/^\/(?!\/)/.test(src) || /^https:\/\//i.test(src))) {
          this.send('EDOU_GALLERY_MEDIA_PICKED',{paths:[src],target});
        } else this.mediaRequest=null;
      }
    },
    render() {
      const pages=this.getPages();
      const photos=pages.reduce((sum,p)=>sum+(Array.isArray(p.items)?p.items.filter(x=>x.src).length:0),0);
      const summary=`${pages.length} page${pages.length===1?'':'s'} · ${photos} placed photograph${photos===1?'':'s'}`;
      const styleButton={background:'#0066ff',color:'#fff',border:0,padding:'12px 18px',fontWeight:700,cursor:'pointer'};
      const panel=h('div',{className:this.props.classNameWrapper,style:{padding:'16px',border:'1px solid #d7d9d6',background:'#f7f7f5'}},
        h('div',{style:{fontSize:'12px',marginBottom:'12px',color:'#555'}},'ADAPTIVE GALLERY / ',summary),
        h('button',{type:'button',style:styleButton,onClick:()=>this.setState({open:true})},'OPEN VISUAL GALLERY EDITOR ↗'),
        h('p',{style:{fontSize:'12px',lineHeight:1.6,color:'#555'}},'Upload new images using the Studio media selector, arrange several photographs per page, choose crop ratios and review the visitor preview. Changes enter this Decap draft; use Publish to update the website.')
      );
      if (!this.state.open) return panel;
      return h('div',{},panel,
        h('div',{style:{position:'fixed',inset:0,zIndex:450,background:'#f7f7f5',display:'flex',flexDirection:'column'}},
          h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',height:'44px',padding:'0 15px',flexShrink:0,background:'#101010',color:'white',fontSize:'12px'}},
            h('span',{},'EDOU / GALLERY STUDIO — Changes sync to your Decap draft'),
            h('button',{type:'button',style:{border:'1px solid #777',background:'#222',color:'#fff',padding:'6px 12px',cursor:'pointer'},onClick:()=>this.setState({open:false})},'CLOSE EDITOR ×')
          ),
          h('iframe',{title:'EDOU Adaptive Gallery Studio',src:P,ref:el=>{this.iframe=el;},onLoad:()=>this.sendInitial(),style:{border:0,width:'100%',flex:1,minHeight:0},sandbox:'allow-scripts allow-same-origin allow-forms allow-downloads'})
        )
      );
    }
  });
  CMS.registerWidget('edouGalleryStudio',GalleryControl);
})();
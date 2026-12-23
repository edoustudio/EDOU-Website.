/* EDOU / Content Studio 7.1 — Decap custom widget.
   One inline workspace edits all project metadata + gallery pages together.
   Decap retains publishing/asset access; no credentials in this script. */
(() => {
  'use strict';
  const CMS = window.CMS;
  if (!CMS || typeof window.createClass !== 'function' || typeof window.h !== 'function') {
    console.error('EDOU Content Studio / Decap widget API not available');
    return;
  }
  const h=window.h;
  let sequence=0;
  const toPlain = v => v && typeof v.toJS==='function' ? v.toJS() : v;
  const goodPath = p => typeof p === 'string' && (/^\/(?!\/)/.test(p)||/^https:\/\//i.test(p));
  const galleryPaths = projects => [...new Set(projects.flatMap(p => [
    ...(Array.isArray(p.images)?p.images:[]).map(im=>typeof im==='string'?im:im?.src),
    ...(Array.isArray(p.gallery_pages)?p.gallery_pages:[]).flatMap(page =>
      (Array.isArray(page.items)?page.items:[]).map(im=>im?.src))
  ]).filter(goodPath))];

  const ContentControl = window.createClass({
    getInitialState(){
      this.mediaId='edou-content-media-'+(++sequence);
      this.mediaRequest=null;
      this.lastMediaKey='';
      this.lastChangeJSON='';
      return {};
    },
    componentDidMount(){this.onStudioMessageBound=this.onStudioMessage.bind(this);window.addEventListener('message',this.onStudioMessageBound);},
    componentWillUnmount(){
      window.removeEventListener('message',this.onStudioMessageBound);
      if(typeof this.props.onRemoveMediaControl==='function')this.props.onRemoveMediaControl(this.mediaId);
    },
    componentDidUpdate(){
      if(!this.mediaRequest)return;
      const mediaPaths=this.props.mediaPaths;
      const selected=mediaPaths && typeof mediaPaths.get==='function'?mediaPaths.get(this.mediaId):null;
      if(!selected)return;
      const paths=(Array.isArray(toPlain(selected))?toPlain(selected):[toPlain(selected)]).filter(goodPath);
      const fingerprint=JSON.stringify(paths);
      if(!paths.length||fingerprint===this.lastMediaKey)return;
      const request=this.mediaRequest;
      this.mediaRequest=null;this.lastMediaKey=fingerprint;
      this.send('EDOU_CONTENT_MEDIA_PICKED',{paths,target:request.target,previews:this.previewMap(paths)});
      if(typeof this.props.onRemoveInsertedMedia==='function')this.props.onRemoveInsertedMedia(this.mediaId);
    },
    getProjects(){const v=toPlain(this.props.value);return Array.isArray(v)?v:[];},
    previewMap(paths){
      const map={};
      if(typeof this.props.getAsset!=='function')return map;
      for(const path of paths){
        try {const asset=this.props.getAsset(path,this.props.field);
          if(asset) map[path]=String(asset.url || (typeof asset.toString==='function'?asset.toString():path));
        }catch(e){/* browser loads public image URL if already published */}
      }
      return map;
    },
    send(type, data={}){
      if(this.iframe?.contentWindow) this.iframe.contentWindow.postMessage({type,...data},location.origin);
    },
    sendInitial(){
      const projects=this.getProjects();
      const paths=galleryPaths(projects);
      this.lastChangeJSON=JSON.stringify(projects);
      this.send('EDOU_CONTENT_INIT',{projects,previews:this.previewMap(paths)});
    },
    onStudioMessage(event){
      if(event.origin!==location.origin||!this.iframe||event.source!==this.iframe.contentWindow||!event.data)return;
      const message=event.data;
      if(message.type==='EDOU_CONTENT_READY')this.sendInitial();
      if(message.type==='EDOU_CONTENT_CHANGE'&&Array.isArray(message.projects)){
        const next=JSON.stringify(message.projects);
        if(next!==this.lastChangeJSON){this.lastChangeJSON=next;this.props.onChange(message.projects);}
      }
      if(message.type==='EDOU_CONTENT_REQUEST_MEDIA')this.openMediaPicker(message.target||null);
    },
    openMediaPicker(target){
      this.mediaRequest={target};this.lastMediaKey='';
      if(typeof this.props.onOpenMediaLibrary==='function'){
        this.props.onOpenMediaLibrary({
          controlID:this.mediaId,forImage:true,allowMultiple:true,value:[],
          field:this.props.field,
          config:this.props.field?.getIn?.(['media_library','config'])
        });
      } else {
        // Fallback never uploads behind Decap's back.
        const src=window.prompt('Paste an image URL already uploaded to the Decap media library:');
        this.mediaRequest=null;
        if(goodPath(src))this.send('EDOU_CONTENT_MEDIA_PICKED',{paths:[src],target});
      }
    },
    render(){
      return h('div',{className:'edou-content-widget',style:{
        position:'relative',left:'50%',transform:'translateX(-50%)',
        width:'calc(100vw - 72px)',maxWidth:'1640px',
        margin:'12px auto 24px',boxSizing:'border-box',background:'#f7f7f5'
      }},
        h('div',{style:{padding:'8px 12px',display:'flex',alignItems:'center',justifyContent:'space-between',
          background:'#141414',color:'#fff',fontSize:'11px',letterSpacing:'.09em'}},
          h('strong',{},'EDOU / CONTENT STUDIO V7.1'),
          h('span',{},'Changes are drafts until you click PUBLISH in Decap')
        ),
        h('iframe',{
          title:'EDOU project content and gallery editor',
          src:'/@dmjn/content-studio/index.html?v=7.1',
          ref:element=>{this.iframe=element;},
          onLoad:()=>this.sendInitial(),
          style:{display:'block',width:'100%',height:'min(84vh,1030px)',minHeight:'620px',
            border:'1px solid #d6d7d3',background:'#f7f7f5'},
          sandbox:'allow-scripts allow-same-origin allow-forms allow-downloads'
        })
      );
    }
  });
  CMS.registerWidget('edouContentStudio',ContentControl);
})();
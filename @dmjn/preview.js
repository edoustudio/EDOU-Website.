/* EDOU / Decap project archive overview. Accurate crop review lives in Gallery Studio. */
(() => {
  if(!window.CMS || !window.createClass || !window.h) return;
  const h=window.h;
  const plain=x=>x&&typeof x.toJS==='function'?x.toJS():x;
  const cl=(n,a,b)=>Math.max(a,Math.min(b,n));
  const StudioPreview=window.createClass({
    getInitialState(){return{project:0,page:0};},
    render(){
      const list=plain(this.props.entry?.getIn?.(['data','projects']))||[];
      if(!Array.isArray(list)||!list.length)return h('div',{className:'edou-cms-preview'},'Create a project to preview the gallery.');
      const pi=cl(this.state.project,0,list.length-1),p=list[pi]||{};
      let pages=Array.isArray(p.gallery_pages)&&p.gallery_pages.length?p.gallery_pages:null;
      if(!pages){
        const imgs=Array.isArray(p.images)?p.images:[];
        pages=imgs.map((im,i)=>({gap:10,items:[typeof im==='string'?{src:im,alt:`Image ${i+1}`,x:1,y:1,cols:12,rows:8}:im]}));
      }
      const ix=cl(this.state.page,0,Math.max(0,pages.length-1));const pg=pages[ix];
      const imgs=(pg&&Array.isArray(pg.items)?pg.items:[]).filter(im=>im&&typeof im.src==='string'&&im.src);
      const url=src=>{try{const a=this.props.getAsset(src);return a&&typeof a.toString==='function'?a.toString():src;}catch{return src;}};
      const grid=h('div',{style:{display:'grid',gridTemplateColumns:'repeat(12,minmax(0,1fr))',gridAutoRows:'34px',gap:Math.max(0,Math.min(20,Number(pg?.gap)||10))+'px',background:'#e8e8e4',padding:'8px'}},
        imgs.map((im,i)=>{
          const cols=cl(Math.round(Number(im.cols)||12),3,12),rows=cl(Math.round(Number(im.rows)||8),2,14);
          const x=cl(Math.round(Number(im.x)||1),1,13-cols),y=cl(Math.round(Number(im.y)||1),1,46-rows);
          return h('div',{key:i,style:{gridColumn:`${x} / span ${cols}`,gridRow:`${y} / span ${rows}`,background:'#f4f4f1',overflow:'hidden',display:'grid',placeItems:'center'}},
            h('img',{src:url(im.src),alt:im.alt||'Gallery photograph',style:{display:'block',width:'100%',height:'100%',objectFit:'contain'}})
          );
        })
      );
      return h('div',{className:'edou-cms-preview'},
        h('p',{className:'edou-cms-kicker'},'EDOU / PROJECT GALLERY OVERVIEW'),
        h('label',{className:'edou-cms-picker-label'},'PREVIEW PROJECT',
          h('select',{className:'edou-cms-picker',value:String(pi),onChange:e=>this.setState({project:Number(e.target.value),page:0})},list.map((x,i)=>h('option',{key:i,value:String(i)},x.title||`Project ${i+1}`)))
        ),
        h('p',{className:'edou-cms-meta'},[p.category||'PROJECT',p.year||''].filter(Boolean).join(' / ')),
        h('h1',{className:'edou-cms-title'},p.title||'Project'),
        h('p',{className:'edou-cms-description'},p.description||''),
        pg?grid:h('div',{className:'edou-cms-stage edou-cms-empty'},'No pages yet. Open the Visual Gallery Studio field to create a layout.'),
        h('div',{className:'edou-cms-pagination'},
          h('button',{type:'button',disabled:ix===0,onClick:()=>this.setState({page:ix-1})},'← PREVIOUS PAGE'),
          h('span',{},`PAGE ${String(pg?ix+1:0).padStart(2,'0')} / ${String(pages.length).padStart(2,'0')}`),
          h('button',{type:'button',disabled:ix>=pages.length-1,onClick:()=>this.setState({page:ix+1})},'NEXT PAGE →')
        ),
        h('p',{className:'edou-cms-hint'},'This pane shows the grid arrangement with uncropped thumbnails. For exact crop previews, frame positioning and re-arrangement, open the Visual Gallery Studio field in the editor. Publish from Decap after review.')
      );
    }
  });
  window.CMS.registerPreviewStyle('/@dmjn/preview.css');
  window.CMS.registerPreviewTemplate('projects',StudioPreview);
})();
/* EDOU / ADAPTIVE VISITOR GALLERY — multi-image pages with non-destructive crops */
(() => {
  'use strict';
  let active = null;
  let lastFocus = null;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const validUrl=s=>typeof s==='string' && (/^\/(?!\/)/.test(s)||/^https:\/\//i.test(s));
  const elem=(tag,klass)=>{const x=document.createElement(tag);if(klass)x.className=klass;return x;};
  const numeric=(x,fallback)=>Number.isFinite(Number(x))?Number(x):fallback;
  const normalizeItem=(im,idx,title)=>{
    if(typeof im==='string')im={src:im};
    if(!im||!validUrl(im.src))return null;
    const cols=clamp(Math.round(numeric(im.cols,12)),3,12);
    const rows=clamp(Math.round(numeric(im.rows,7)),2,14);
    const fit=im.fit==='cover'?'cover':'contain';
    const item={src:im.src,alt:String(im.alt||title+` image ${idx+1}`),fit,
      x:clamp(Math.round(numeric(im.x,1)),1,13-cols),y:clamp(Math.round(numeric(im.y,1)),1,46-rows),cols,rows,
      crop:null};
    if(fit==='cover'&&im.crop){
      const w=clamp(numeric(im.crop.w,1),.02,1),h=clamp(numeric(im.crop.h,1),.02,1);
      item.crop={x:clamp(numeric(im.crop.x,0),0,1-w),y:clamp(numeric(im.crop.y,0),0,1-h),w,h};
    }
    return item;
  };
  function pagesOf(project){
    const title=project.title||'Project';
    if(Array.isArray(project.gallery_pages)&&project.gallery_pages.length){
      const pages=project.gallery_pages.slice(0,50).map((page,index)=>{
        const items=(Array.isArray(page.items)?page.items:[]).slice(0,80).map((x,i)=>normalizeItem(x,i,title)).filter(Boolean);
        return{label:`PAGE ${String(index+1).padStart(2,'0')}`,gap:clamp(numeric(page.gap,10),0,32),items};
      });
      // Do not hide legacy photos if an editor created only empty draft pages.
      if(pages.some(p=>p.items.length)) return pages;
    }
    const legacy=Array.isArray(project.images)?project.images:[];
    return legacy.map((im,i)=>({label:`PAGE ${String(i+1).padStart(2,'0')}`,gap:10,items:[normalizeItem({...(typeof im==='string'?{src:im}:im),cols:12,rows:8,x:1,y:1},i,title)].filter(Boolean)}));
  }
  function fitImage(frame,img,item){
    const slot=frame.querySelector('.edou-layout-aperture');
    if(!slot||!img.naturalWidth||!img.naturalHeight)return;
    const fw=frame.clientWidth,fh=frame.clientHeight,nw=img.naturalWidth,nh=img.naturalHeight;
    if(fw<=0||fh<=0)return;
    const c=item.crop;
    if(item.fit==='cover'&&c){
      // The crop must keep its source-pixel ratio even in a rectangular grid cell.
      const ratio=(nw*c.w)/(nh*c.h);
      const aw=Math.min(fw,fh*ratio),ah=aw/ratio;
      Object.assign(slot.style,{width:aw+'px',height:ah+'px',left:(fw-aw)/2+'px',top:(fh-ah)/2+'px'});
      const scale=Math.min(aw/(nw*c.w),ah/(nh*c.h));
      Object.assign(img.style,{width:nw*scale+'px',height:nh*scale+'px',left:-c.x*nw*scale+'px',top:-c.y*nh*scale+'px',transform:'none'});
    }else{
      Object.assign(slot.style,{width:'100%',height:'100%',left:'0px',top:'0px'});
      const scale=Math.min(fw/nw,fh/nh);
      const w=nw*scale,h=nh*scale;
      Object.assign(img.style,{width:w+'px',height:h+'px',left:(fw-w)/2+'px',top:(fh-h)/2+'px',transform:'none'});
    }
  }
  const modal=elem('div','edou-layout-modal');modal.hidden=true;modal.setAttribute('role','dialog');
  modal.setAttribute('aria-label','Original uncropped photograph');modal.setAttribute('aria-modal','true');
  modal.innerHTML=`<div class="edou-layout-modal-top"><span class="edou-layout-modal-name"></span><span class="edou-layout-modal-count"></span><button type="button" class="edou-layout-modal-close" aria-label="Close full image">CLOSE ×</button></div><div class="edou-layout-modal-body"><button type="button" class="edou-layout-modal-prev" aria-label="Previous image">←</button><img alt="" class="edou-layout-original"><button type="button" class="edou-layout-modal-next" aria-label="Next image">→</button></div><div class="edou-layout-modal-caption"></div>`;
  document.body.appendChild(modal);
  const original=modal.querySelector('.edou-layout-original');
  function close(){if(modal.hidden)return;modal.hidden=true;original.removeAttribute('src');document.body.classList.remove('edou-layout-modal-open');if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;}
  function showFull(){
    if(!active||modal.hidden||!active.items[active.fullIndex])return;
    const im=active.items[active.fullIndex];
    original.src=im.src;original.alt=im.alt;
    modal.querySelector('.edou-layout-modal-name').textContent=active.title;
    modal.querySelector('.edou-layout-modal-caption').textContent=im.alt;
    modal.querySelector('.edou-layout-modal-count').textContent=`${String(active.fullIndex+1).padStart(2,'0')} / ${String(active.items.length).padStart(2,'0')}`;
    modal.querySelector('.edou-layout-modal-prev').disabled=active.fullIndex===0;
    modal.querySelector('.edou-layout-modal-next').disabled=active.fullIndex===active.items.length-1;
  }
  function openFull(item){if(!active)return;lastFocus=document.activeElement;active.fullIndex=active.items.indexOf(item);modal.hidden=false;document.body.classList.add('edou-layout-modal-open');showFull();modal.querySelector('.edou-layout-modal-close').focus({preventScroll:true});}
  function fullStep(n){if(!active||modal.hidden)return;active.fullIndex=clamp(active.fullIndex+n,0,active.items.length-1);showFull();}
  modal.querySelector('.edou-layout-modal-close').addEventListener('click',close);
  modal.querySelector('.edou-layout-modal-prev').addEventListener('click',()=>fullStep(-1));
  modal.querySelector('.edou-layout-modal-next').addEventListener('click',()=>fullStep(1));
  modal.addEventListener('click',event=>{if(event.target===modal)close();});
  document.addEventListener('keydown',event=>{
    if(!modal.hidden){
      if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();}
      if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();event.stopImmediatePropagation();fullStep(event.key==='ArrowRight'?1:-1);}
      if(event.key==='Tab'){
        const targets=[modal.querySelector('.edou-layout-modal-close'),modal.querySelector('.edou-layout-modal-prev'),modal.querySelector('.edou-layout-modal-next')].filter(b=>!b.disabled);
        if(event.shiftKey&&document.activeElement===targets[0]){event.preventDefault();targets[targets.length-1].focus();}
        else if(!event.shiftKey&&document.activeElement===targets[targets.length-1]){event.preventDefault();targets[0].focus();}
      }
      return;
    }
    if(!active||!active.container.isConnected||document.getElementById('atlas-detail')?.hidden)return;
    if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      if(active.pages.length>1){event.preventDefault();event.stopImmediatePropagation();active.show(active.index+(event.key==='ArrowRight'?1:-1));}
    }
  },true);
  function render(container,project,opts={}){
    close();container.replaceChildren();
    const pages=pagesOf(project);
    if(!pages.length||!pages.some(p=>p.items.length)){
      active=null;if(typeof opts.fallback==='function')container.appendChild(opts.fallback());return;
    }
    const viewer=elem('section','edou-layout-viewer');viewer.setAttribute('aria-label',(project.title||'Project')+' image gallery');
    viewer.innerHTML=`<div class="edou-layout-heading"><span>SELECTED WORK / PHOTOGRAPHIC ARCHIVE</span><span class="edou-layout-head-count"></span></div><div class="edou-layout-page" aria-live="polite"></div><div class="edou-layout-footer"><button class="edou-layout-back" type="button">← PREVIOUS PAGE</button><span class="edou-layout-page-label"></span><button class="edou-layout-forward" type="button">NEXT PAGE →</button></div><div class="edou-layout-page-tabs" aria-label="Choose gallery page"></div><p class="edou-layout-hint">CLICK A PHOTOGRAPH TO VIEW THE ORIGINAL / ESC TO CLOSE</p>`;
    container.appendChild(viewer);
    const pageStage=viewer.querySelector('.edou-layout-page');
    const prev=viewer.querySelector('.edou-layout-back');const next=viewer.querySelector('.edou-layout-forward');
    const label=viewer.querySelector('.edou-layout-page-label');const tabs=viewer.querySelector('.edou-layout-page-tabs');
    let ro=null;
    const gallery={title:String(project.title||'Project'),container,pages,index:0,items:pages.flatMap(p=>p.items),fullIndex:0,show(i,record=true){
      if(active!==gallery)return;
      const index=clamp(i,0,pages.length-1);const changed=index!==gallery.index;gallery.index=index;
      if(ro){ro.disconnect();ro=null;}
      const data=pages[index];pageStage.replaceChildren();
      const grid=elem('div','edou-layout-grid');grid.style.setProperty('--gap',data.gap+'px');pageStage.appendChild(grid);
      const assignments=[];
      data.items.forEach(item=>{
        const button=elem('button','edou-layout-tile');button.type='button';button.setAttribute('aria-label','View original: '+item.alt);
        button.style.gridColumn=`${item.x} / span ${item.cols}`;
        button.style.gridRow=`${item.y} / span ${item.rows}`;
        button.style.setProperty('--tile-ratio',String(item.cols/item.rows));
        const aperture=elem('span','edou-layout-aperture');const image=elem('img','edou-layout-photo');
        image.src=item.src;image.alt=item.alt;image.loading='lazy';image.decoding='async';
        aperture.appendChild(image);button.appendChild(aperture);button.addEventListener('click',()=>openFull(item));
        image.addEventListener('error',()=>{const failed=elem('span','edou-layout-error');failed.textContent='IMAGE UNAVAILABLE';button.appendChild(failed);});
        image.addEventListener('load',()=>fitImage(button,image,item));
        assignments.push({button,image,item});grid.appendChild(button);
      });
      const layout=()=>{
        if(!grid.isConnected)return;
        const gap=data.gap;
        const cell=(grid.clientWidth-gap*11)/12;
        grid.style.setProperty('--cell',Math.max(8,cell)+'px');
        for(const a of assignments)if(a.image.naturalWidth)fitImage(a.button,a.image,a.item);
      };
      ro=new ResizeObserver(layout);ro.observe(grid);requestAnimationFrame(layout);
      label.textContent=`PAGE ${String(index+1).padStart(2,'0')} / ${String(pages.length).padStart(2,'0')}`;
      viewer.querySelector('.edou-layout-head-count').textContent=`${data.items.length} IMAGE${data.items.length===1?'':'S'}`;
      prev.disabled=index===0;next.disabled=index===pages.length-1;
      tabs.replaceChildren();pages.forEach((p,j)=>{
        const tab=elem('button','edou-layout-tab');tab.type='button';tab.textContent=String(j+1).padStart(2,'0');tab.setAttribute('aria-current',String(j===index));tab.addEventListener('click',()=>gallery.show(j));tabs.appendChild(tab);
      });
      if(record && changed){window.dispatchEvent(new CustomEvent('edou-gallery-page', {detail:{slug:project.slug||'',index}}));}
    }};
    active=gallery;prev.addEventListener('click',()=>gallery.show(gallery.index-1));next.addEventListener('click',()=>gallery.show(gallery.index+1));gallery.show(0,false);
  }
  window.EDOU_Gallery={render,closeLightbox:close,showPage(index,record=false){if(active)active.show(index,record);}};
})();
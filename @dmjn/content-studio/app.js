
/* EDOU / ADAPTIVE GALLERY STUDIO — CMS-CONNECTED EDITION
   Edits are sent to the parent Decap CMS widget, not to GitHub directly.
   Images remain original and cropping is non-destructive. */
(() => {
  'use strict';
  const embedded = window.parent !== window;
  const $ = (q, root=document) => root.querySelector(q);
  const $$ = (q, root=document) => [...root.querySelectorAll(q)];
  const el = (tag, cls, text) => { const e=document.createElement(tag); if(cls)e.className=cls; if(text!=null)e.textContent=text; return e; };
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  let seq=0;
  const uid=()=>`edou-${Date.now().toString(36)}-${++seq}`;
  const demoAssets=[
    {"id": "sphere", "name": "Kintsugi D. / Sphere", "src": "/images/uploads/screenshot-2026-12-23-090708.png", "publishSrc": "/images/uploads/screenshot-2026-12-23-090708.png", "local": false},
    {"id": "cube1", "name": "Kintsugi D. / Cube I", "src": "/images/uploads/screenshot-2026-12-23-090434.png", "publishSrc": "/images/uploads/screenshot-2026-12-23-090434.png", "local": false},
    {"id": "cube2", "name": "Kintsugi D. / Cube II", "src": "/images/uploads/screenshot-2026-12-23-090525.png", "publishSrc": "/images/uploads/screenshot-2026-12-23-090525.png", "local": false}
  ];
  const seedAssets = embedded ? [] : demoAssets;
  const newTile=(assetId=null,cols=6,rows=6,x=1,y=1)=>({id:uid(),assetId,cols,rows,x,y,fit:'contain',zoom:1,fx:0,fy:0,crop:null,alt:''});
  const newPage=(num)=>({id:uid(),name:`PAGE ${String(num).padStart(2,'0')}`,layout:'hero',gap:10,tiles:[]});
  const page1=newPage(1);page1.layout='custom';page1.arrangeCycle=1;
  page1.tiles=embedded?[]:[newTile('sphere',6,8,1,1),newTile('cube1',6,4,7,1),newTile('cube2',6,4,7,5)];
  const page2=newPage(2);page2.tiles=[newTile('cube1',12,8,1,1)];
  const state={assets:seedAssets,pages:embedded?[page1]:[page1,page2],pageIndex:0,selectedId:page1.tiles[0]?.id||null,mode:'edit',device:'desktop',cropOrigin:null,cropId:null,arrangementCycle:0};
  // V8: project metadata and gallery state share the same visual workspace.
  const studioProjects=[
    {slug:'kintsugi-d',diagram:'cube',x:15,y:24,title:'Kintsugi D.',category:'Sculptural object',year:'2024',stage:'Realized Series',description:'A geometric sculptural series exploring fracture, repair, and the visual tension between broken and whole.',note:'A continuing EDOU series of sculptures and objects.',shop:'',available:true},
    {slug:'metal-wallet',title:'Metal Wallet',category:'Product design',year:'2026',stage:'In development',description:'A folded stainless-steel and leather wallet concept.',note:'',shop:'',available:false},
    {slug:'dominoes',title:'Domino Set',category:'Object / Game',year:'2026',stage:'Concept',description:'An experimental domino set and modular case.',note:'',shop:'',available:false},
    {slug:'birdhouse',title:'Eco Birdhouse',category:'Product / Habitat',year:'2026',stage:'In development',description:'Recycled-paper habitat concept.',note:'',shop:'',available:false},
    {slug:'modular-living',title:'Modular Living',category:'Spatial system',year:'2026',stage:'Exploration',description:'A spatial system exploration.',note:'',shop:'',available:false},
    {slug:'architecture-studies',title:'Architectural Works',category:'Architecture',year:'2021–CURRENT',stage:'Concept',description:'Architectural concepts, spatial studies, designs and drawings.',note:'',shop:'',available:false}
  ];
  let activeStudioProject=0;
  let unifiedCMS = false;
  let originals = [];
  const studioLayouts=new Map();
  const snapshotStudio=()=>JSON.parse(JSON.stringify({pages:state.pages,assets:state.assets,pageIndex:state.pageIndex,selectedId:state.selectedId,arrangementCycle:state.arrangementCycle}));
  studioLayouts.set(0,snapshotStudio());
  const templates={hero:[[1,1,12,8]],split:[[1,1,6,7],[7,1,6,7]],editorial:[[1,1,8,6],[9,1,4,3],[9,4,4,3]],grid:[[1,1,6,6],[7,1,6,6],[1,7,6,6],[7,7,6,6]],triptych:[[1,1,4,7],[5,1,4,7],[9,1,4,7]]};
  const refs={
    pageList:$('#page-list'),presetList:$('#preset-list'),grid:$('#page-grid'),inspector:$('#inspector'),library:$('#library-grid'),paper:$('#page-paper'),canvasWrap:$('#canvas-wrap'),work:$('.workspace'),fileInput:$('#file-input'),cropModal:$('#crop-modal'),cropSource:$('#crop-source'),cropSourceSlot:$('#crop-source-slot'),cropSelection:$('#crop-selection'),cropImage:$('#crop-image'),cropPreviewWindow:$('#crop-preview-window'),cropPreviewImage:$('#crop-preview-image'),cropStage:$('#crop-stage'),fullModal:$('#full-modal'),fullImage:$('#full-image'),toast:$('#toast')
  };
  let toastTimer=null; let resizeObserver=null;let cropDrag=null; let cropReturnFocus=null;
  const page=()=>state.pages[state.pageIndex];
  const selected=()=>page().tiles.find(t=>t.id===state.selectedId)||null;
  const assetById=id=>state.assets.find(a=>a.id===id)||null;
  const undoStack=[];
  const redoStack=[];
  const HISTORY_MAX=60;
  let isReady = !embedded;
  let currentProjectTitle = 'Project';
  let bridgeChangeTimer = null;
  let lastBridgeJSON = '';
  const pathOK = path => typeof path === 'string' && (/^\/(?!\/)/.test(path) || /^https:\/\//i.test(path));
  const round = n => Math.round(Number(n)*100000)/100000;
  const serializePages = saved => saved.pages.map((p,i)=>({
    id:p.id, order:i+1, name:p.name||`PAGE ${String(i+1).padStart(2,"0")}`, layout:p.layout,
    gap:Number(p.gap)||10,
    items:p.tiles.map((t,j)=>{
      const a=saved.assets.find(a=>a.id===t.assetId);
      const result={id:t.id,order:j+1,x:t.x,y:t.y,cols:t.cols,rows:t.rows,
        src: a?.publishSrc || '', alt:t.alt||a?.name||'',
        fit:t.fit==='cover'?'cover':'contain'};
      if(result.fit==='cover' && t.crop){
        result.crop={x:round(t.crop.x),y:round(t.crop.y),w:round(t.crop.w),h:round(t.crop.h)};
      }
      return result;
    })
  }));
  const exportPages = () => serializePages(state);
  function bridgeSend(type, data={}) {
    if (!embedded) return;
    window.parent.postMessage({type,...data}, location.origin);
  }
  function collectProjects() {
    if (!unifiedCMS) return [];
    return studioProjects.map((p,i)=>{
      const saved = i === activeStudioProject ? snapshotStudio() : studioLayouts.get(i);
      const original = originals[i] || {};
      return {...original,
        slug:p.slug || original.slug || `new-project-${i+1}`,
        title:p.title, description:p.description, category:p.category,
        year:p.year, stage:p.stage, note:p.note,
        shop_url:p.shop || '', available:!!p.available,
        diagram:p.diagram||original.diagram||'abstract',
        x:clamp(Math.round(Number(p.x)||50),10,90),
        y:clamp(Math.round(Number(p.y)||50),12,87),
        gallery_pages:saved ? serializePages(saved) : (original.gallery_pages || [])
      };
    });
  }
  function importCMSProjects(msg) {
    if (!Array.isArray(msg.projects)) return;
    unifiedCMS = true;
    originals = JSON.parse(JSON.stringify(msg.projects));
    studioProjects.splice(0,studioProjects.length,
      ...originals.map((p,i)=>({slug:p.slug||`project-${i+1}`,title:p.title||'Untitled Project',
        diagram:p.diagram||'abstract',x:Number(p.x)||50,y:Number(p.y)||50,
        description:p.description||'',category:p.category||'',year:p.year||'',
        stage:p.stage||'',note:p.note||'',shop:p.shop_url||'',available:!!p.available})));
    activeStudioProject = 0;
    studioLayouts.clear();
    // Preserve the source image paths, only substituting Decap's temporary asset URLs in previews.
    const project = originals[0] || {gallery_pages:[],images:[]};
    importCMSProject({title:project.title,category:project.category,
      description:project.description,year:project.year,
      pages:project.gallery_pages||[],images:project.images||[],
      previews:msg.previews||{}});
    studioLayouts.set(0,snapshotStudio());
    isReady = true;
    showProjectMetadata();
    lastBridgeJSON = JSON.stringify(collectProjects());
    $('.local-badge').textContent='DECAP CONNECTED / PUBLISH IN CMS';
    toast('EDOU CONTENT STUDIO / All project text and galleries are editable.');
  }
  function importOtherProject(index){
    const p=originals[index]||{};
    importCMSProject({title:p.title,description:p.description,year:p.year,
      category:p.category,pages:p.gallery_pages||[],images:p.images||[],
      previews:window.edouPreviews||{}});
    studioLayouts.set(index,snapshotStudio());
  }
  function informParent() {
    if(!embedded || !isReady) return;
    clearTimeout(bridgeChangeTimer);
    bridgeChangeTimer=setTimeout(()=>{
      const pages=exportPages(), projects=unifiedCMS?collectProjects():null;
      const next=JSON.stringify(unifiedCMS?projects:pages);
      if(next===lastBridgeJSON) return;
      lastBridgeJSON=next;
      if(unifiedCMS) bridgeSend('EDOU_CONTENT_CHANGE',{projects});
      else bridgeSend('EDOU_GALLERY_CHANGE',{pages});
    },120);
  }
  function importCMSProject(data) {
    if(!data || !Array.isArray(data.pages)) return;
    const title=String(data.title||'Project').slice(0,150);
    currentProjectTitle=title;
    $('.side-head h2').textContent=title;
    $('.page-paper h1').textContent=title;
    $('.page-description').textContent=String(data.description||'');
    $('#page-meta').textContent=String(data.category||'PROJECT').toUpperCase()+' / '+String(data.year||'');
    state.assets=[];
    const byPath=new Map();
    function addAsset(path,alt,preview){
      if(!pathOK(path))return null;
      if(byPath.has(path))return byPath.get(path);
      const id=uid();
      state.assets.push({id,name:String(alt||path.split('/').pop()||'Photograph').slice(0,250),src:preview||path,publishSrc:path,local:false});
      byPath.set(path,id);return id;
    }
    const pages=data.pages.slice(0,50).map((p,i)=>{
      const result=newPage(i+1);
      result.id=typeof p?.id==='string'?p.id:uid();
      result.layout=String(p?.layout||'custom');result.gap=clamp(Number(p?.gap)||10,0,32);
      result.tiles=(Array.isArray(p?.items)?p.items:[]).slice(0,80).map(t=>{
        const src=pathOK(t?.src)?t.src:'';
        const cols=clamp(Math.round(Number(t?.cols)||4),3,12), rows=clamp(Math.round(Number(t?.rows)||4),2,14);
        const x=clamp(Math.round(Number(t?.x)||1),1,13-cols), y=clamp(Math.round(Number(t?.y)||1),1,45-rows);
        const tile=newTile(src?addAsset(src,t?.alt,data.previews?.[src]):null,cols,rows,x,y);
        tile.id=typeof t?.id==='string'?t.id:uid();
        tile.fit=t?.fit==='cover'?'cover':'contain';
        tile.alt=String(t?.alt||'');
        if(tile.fit==='cover' && t?.crop){
          const c=t.crop;
          const w=clamp(Number(c.w)||1,.02,1),h=clamp(Number(c.h)||1,.02,1);
          tile.crop={x:clamp(Number(c.x)||0,0,1-w),y:clamp(Number(c.y)||0,0,1-h),w,h};
        }
        return tile;
      });
      return result;
    });
    state.pages=pages.length?pages:[newPage(1)];
    if(Array.isArray(data.images)){
      data.images.forEach((im,i)=>{
        const src=typeof im==='string'?im:im?.src;
        addAsset(src,typeof im==='string'?'Photograph '+(i+1):im?.alt,data.previews?.[src]);
      });
    }
    state.pageIndex=0;
    state.selectedId=state.pages[0].tiles[0]?.id||null;
    undoStack.length=0;redoStack.length=0;
    isReady=true;
    lastBridgeJSON=JSON.stringify(exportPages());
    renderAll();
    toast('CONNECTED TO DECAP / Change layouts, then publish in the CMS.');
  }
  function mediaPicked(data){
    const paths=(Array.isArray(data.paths)?data.paths:[data.paths]).filter(pathOK);
    if(!paths.length){toast('NO PHOTO SELECTED');return;}
    const before=snapshot();
    const target=page().tiles.find(t=>t.id===data.target);
    paths.forEach((src,i)=>{
      let asset=state.assets.find(a=>a.publishSrc===src);
      if(!asset){asset={id:uid(),name:String(src.split('/').pop()||'Photograph').slice(0,200),src:data.previews?.[src]||src,publishSrc:src,local:false};state.assets.push(asset);}
      if(i===0 && target){target.assetId=asset.id;target.crop=null;target.fit='contain';}
      else {const pos=findEmptyPosition(4,4);page().tiles.push(newTile(asset.id,4,4,pos.x,pos.y));}
    });
    state.selectedId=(target||page().tiles[page().tiles.length-1])?.id||null;
    page().layout='custom';
    storeHistory(before);renderAll();toast(paths.length+' PHOTO(S) ADDED / Publish changes in Decap.');
  }
  if(embedded){
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin || event.source!==window.parent || !event.data || typeof event.data!=='object')return;
      if(event.data.type==='EDOU_GALLERY_INIT') importCMSProject(event.data);
      if(event.data.type==='EDOU_CONTENT_INIT') {window.edouPreviews=event.data.previews||{};importCMSProjects(event.data);}
      if(event.data.type==='EDOU_GALLERY_MEDIA_PICKED'||event.data.type==='EDOU_CONTENT_MEDIA_PICKED') mediaPicked(event.data);
    });
    window.addEventListener('load',()=>{bridgeSend('EDOU_GALLERY_READY');bridgeSend('EDOU_CONTENT_READY');});
  }

  const snapshot=()=>JSON.parse(JSON.stringify({pages:state.pages,assets:state.assets,pageIndex:state.pageIndex,selectedId:state.selectedId,arrangementCycle:state.arrangementCycle}));
  function updateHistoryButtons(){
    const undo=$('#undo-btn'),redo=$('#redo-btn');
    if(undo){undo.disabled=undoStack.length===0;undo.title=`Undo (${undoStack.length} available) · Ctrl+Z`;}
    if(redo){redo.disabled=redoStack.length===0;redo.title=`Redo (${redoStack.length} available) · Ctrl+Shift+Z`;}
  }
  function storeHistory(before){
    if(!before)return;
    if(JSON.stringify(before)===JSON.stringify(snapshot()))return;
    undoStack.push(before);if(undoStack.length>HISTORY_MAX)undoStack.shift();
    redoStack.length=0;updateHistoryButtons();informParent();
  }
  function restoreSnapshot(saved){
    state.pages=saved.pages;state.assets=saved.assets;state.pageIndex=saved.pageIndex;state.selectedId=saved.selectedId;state.arrangementCycle=saved.arrangementCycle;
    renderAll();informParent();
  }
  function undo(){
    if(!refs.cropModal.hidden)return toast('FINISH OR CANCEL THE CROP BEFORE UNDO.');
    if(!undoStack.length)return toast('NOTHING TO UNDO');
    redoStack.push(snapshot());restoreSnapshot(undoStack.pop());updateHistoryButtons();toast('UNDO / Previous composition restored.');
  }
  function redo(){
    if(!refs.cropModal.hidden)return toast('FINISH OR CANCEL THE CROP BEFORE REDO.');
    if(!redoStack.length)return toast('NOTHING TO REDO');
    undoStack.push(snapshot());restoreSnapshot(redoStack.pop());updateHistoryButtons();toast('REDO / Change restored.');
  }
  const imgOf=tile=>assetById(tile.assetId)?.src||'';
  function toast(message){refs.toast.textContent=message;refs.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>refs.toast.classList.remove('show'),3100);}
  function pageLabel(i){return `PAGE ${String(i+1).padStart(2,'0')}`;}
  function renderPages(){
    refs.pageList.replaceChildren();
    state.pages.forEach((p,i)=>{
      const button=el('button','page-item'+(state.pageIndex===i?' selected':''));button.type='button';
      button.setAttribute('aria-current',i===state.pageIndex?'page':'false');
      const icon=el('span','page-icon');for(let n=0;n<3;n++)icon.appendChild(el('span'));
      const labels=el('span','page-labels');labels.append(el('strong','',pageLabel(i)),el('small','',`${p.tiles.length} IMAGE${p.tiles.length===1?'':'S'} · ${p.layout.toUpperCase()}`));
      button.append(icon,labels,el('span','page-selected-arrow',i===state.pageIndex?'→':''));
      button.addEventListener('click',()=>setPage(i));refs.pageList.appendChild(button);
    });
  }
  function setPage(i){
    if(i<0||i>=state.pages.length)return;
    state.pageIndex=i;state.selectedId=state.mode==='edit'?(page().tiles[0]?.id||null):null;
    renderAll();
  }
  function addPage(){
    const before=snapshot();
    const p=newPage(state.pages.length+1);p.tiles=[newTile(null,12,8)];state.pages.push(p);state.pageIndex=state.pages.length-1;state.selectedId=p.tiles[0].id;
    storeHistory(before);renderAll();toast('PAGE ADDED / Start with a layout or add an image.');
  }
  function collision(a,b){return a.x < b.x+b.cols && a.x+a.cols>b.x && a.y < b.y+b.rows && a.y+a.rows>b.y;}
  function positionClear(tile,x,y,cols=tile.cols,rows=tile.rows){
    const probe={x,y,cols,rows};
    if(x<1||x+cols>13||y<1||y+rows>45)return false;
    return page().tiles.every(other=>other.id===tile.id||!collision(probe,other));
  }
  function findEmptyPosition(cols,rows,excludeId=null){
    for(let y=1;y<=40-rows;y++)for(let x=1;x<=13-cols;x++){
      const candidate={x,y,cols,rows};
      if(page().tiles.every(t=>t.id===excludeId||!collision(t,candidate)))return{x,y};
    }
    return{x:1,y:Math.max(1,...page().tiles.map(t=>t.y+t.rows))};
  }
  function positionTile(tile,x,y,cols=tile.cols,rows=tile.rows){
    if(!positionClear(tile,x,y,cols,rows)){toast('GRID POSITION OCCUPIED / Choose an open space.');return false;}
    const before=snapshot();
    Object.assign(tile,{x,y,cols,rows});page().layout='custom';storeHistory(before);renderAll();return true;
  }
  function reArrange(){
    const p=page(),items=p.tiles;
    if(!items.length)return toast('ADD A PHOTO FIRST / Nothing to re-arrange.');
    const before=snapshot();
    const mode=p.arrangeCycle||0;
    p.arrangeCycle=(mode+1)%6;
    const flexible=$('#arrange-resize-checkbox').checked;
    const permutations=[
      items.slice(),
      items.slice().reverse(),
      [...items].sort((a,b)=>(b.rows*b.cols)-(a.rows*a.cols)),
      [...items].sort((a,b)=>a.rows*b.cols-b.rows*a.cols),
      [ ...items.filter((_,i)=>i%2===0), ...items.filter((_,i)=>i%2===1) ],
      items.slice().reverse()
    ];
    const ordered=permutations[mode];
    const targetWidths=[ [6,6,6,6], [7,5,7,5], [4,8,4,8], [5,7,5,7], [8,4,4,8], [6,4,6,4] ];
    // Compute sizes first, before moving tiles. Never stretch the photograph.
    if(flexible){
      ordered.forEach((t,i)=>{
        const ratio=t.rows/t.cols;
        const requested=targetWidths[mode][i%4];
        const safeMax=Math.max(3,Math.min(12,Math.floor(14/ratio)));
        const w=clamp(requested,3,safeMax);
        t.cols=w;
        t.rows=clamp(Math.round(w*ratio),3,14);
      });
    }
    const placed=[];
    const overlaps=(probe)=>placed.some(t=>collision(t,probe));
    ordered.forEach((tile,i)=>{
      const choices=[];
      for(let y=1;y<=45-tile.rows;y++){
        for(let x=1;x<=13-tile.cols;x++){
          if(overlaps({x,y,cols:tile.cols,rows:tile.rows}))continue;
          let score;
          if(mode===0)score=y*100+x;                   // compact rows
          else if(mode===1)score=y*100+(13-x);          // reverse rows
          else if(mode===2)score=x*75+y;               // column-first packing
          else if(mode===3)score=(13-x)*75+y;          // right-first column stack
          else if(mode===4)score=y*100+Math.abs(x-(7-tile.cols/2))*2; // centered
          else score=y*100+Math.abs(x-(i%2?13-tile.cols:1))*3; // alternating
          choices.push({x,y,score});
        }
      }
      choices.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
      const pick=choices[0];
      if(pick){tile.x=pick.x;tile.y=pick.y;placed.push(tile);}
      else { // Preserve everything even for unusually crowded pages.
        const pos=findEmptyPositionForArray(placed,tile.cols,tile.rows);
        tile.x=pos.x;tile.y=pos.y;placed.push(tile);
      }
    });
    p.layout='custom';
    storeHistory(before);renderAll();
    const names=['COMPACT ROWS','REVERSE COMPOSITION','LEFT COLUMNS','RIGHT COLUMNS','CENTERED GRID','ALTERNATING LAYOUT'];
    $('#arrange-variant-label').textContent=`CONFIGURATION ${String(mode+1).padStart(2,'0')} / 06 · ${names[mode]}`;
    toast(`${names[mode]} / ${flexible?'PROPORTIONAL RESIZE ENABLED':'ORIGINAL FRAME SIZES PRESERVED'}`);
  }
  // The five directional alignments snap a selected image to the nearest
  // adjacent image edge in that direction; if absent, to a page edge.
  function alignTile(tile,direction){
    const others=page().tiles.filter(t=>t.id!==tile.id);
    const right=t=>t.x+t.cols,bottom=t=>t.y+t.rows;
    const perpendicularOverlap=(a,b,axis)=>axis==='x'
      ? a.y<bottom(b)&&bottom(a)>b.y
      : a.x<right(b)&&right(a)>b.x;
    const axis=(direction==='left'||direction==='right')?'x':'y';
    let candidates=[];
    if(direction==='left')candidates=others.filter(o=>right(o)<=tile.x);
    if(direction==='right')candidates=others.filter(o=>o.x>=right(tile));
    if(direction==='up')candidates=others.filter(o=>bottom(o)<=tile.y);
    if(direction==='down')candidates=others.filter(o=>o.y>=bottom(tile));
    // Consider overlapping perpendicular spans first, then closest edge.
    const distance=o=>direction==='left'?tile.x-right(o):direction==='right'?o.x-right(tile):direction==='up'?tile.y-bottom(o):o.y-bottom(tile);
    candidates.sort((a,b)=>Number(perpendicularOverlap(tile,b,axis))-Number(perpendicularOverlap(tile,a,axis))||distance(a)-distance(b));
    let desiredX=tile.x,desiredY=tile.y;
    const neighbor=candidates[0];
    if(direction==='left')desiredX=neighbor?right(neighbor):1;
    if(direction==='right')desiredX=neighbor?neighbor.x-tile.cols:13-tile.cols;
    if(direction==='up')desiredY=neighbor?bottom(neighbor):1;
    if(direction==='down')desiredY=neighbor?neighbor.y-tile.rows:Math.max(1,Math.min(44-tile.rows,Math.max(14,...others.map(bottom))-tile.rows));
    if(direction==='center'){
      desiredX=Math.round((13-tile.cols)/2);
      const contentBottom=Math.max(14,...others.map(bottom));
      desiredY=Math.max(1,Math.round((contentBottom-tile.rows)/2));
    }
    desiredX=clamp(desiredX,1,13-tile.cols);
    desiredY=clamp(desiredY,1,44-tile.rows);
    // If the aligned position is occupied, find the closest free snapped
    // position rather than failing simply because another image is nearby.
    const choices=[];
    for(let y=1;y<=44-tile.rows;y++)for(let x=1;x<=13-tile.cols;x++){
      if(!positionClear(tile,x,y))continue;
      const axisDistance=(axis==='x'?Math.abs(x-desiredX):Math.abs(y-desiredY));
      const crossDistance=(axis==='x'?Math.abs(y-desiredY):Math.abs(x-desiredX));
      const score=direction==='center'?(Math.abs(x-desiredX)+Math.abs(y-desiredY))*10:axisDistance*100+crossDistance*2;
      choices.push({x,y,score});
    }
    choices.sort((a,b)=>a.score-b.score||Math.abs(a.x-tile.x)+Math.abs(a.y-tile.y)-Math.abs(b.x-tile.x)-Math.abs(b.y-tile.y));
    if(!choices.length)return toast('NO FREE POSITION AVAILABLE FOR THIS FRAME.');
    const pick=choices[0];
    if(pick.x===tile.x&&pick.y===tile.y)return toast('ALREADY ALIGNED / No changes needed.');
    positionTile(tile,pick.x,pick.y);
    toast(`${direction.toUpperCase()} ALIGNED / ${neighbor?'Nearest image edge':'Page edge or open grid space'}.`);
  }
  function alignSymbol(direction){
    const lines={up:'<line x1="4" y1="4" x2="28" y2="4"/><rect x="10" y="7" width="12" height="13"/>',down:'<rect x="10" y="11" width="12" height="13"/><line x1="4" y1="28" x2="28" y2="28"/>',left:'<line x1="4" y1="4" x2="4" y2="28"/><rect x="7" y="10" width="13" height="12"/>',right:'<rect x="12" y="10" width="13" height="12"/><line x1="28" y1="4" x2="28" y2="28"/>',center:'<line x1="16" y1="3" x2="16" y2="29"/><rect x="10" y="10" width="12" height="12"/>'};
    return `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">${lines[direction]}</svg>`;
  }
  function beginMove(e,element,tile){
    if(state.mode!=='edit'||(e.pointerType==='mouse'&&e.button!==0))return;
    e.preventDefault();e.stopPropagation();selectTile(tile.id);
    const g=refs.grid.getBoundingClientRect();
    const unit=(Number.parseFloat(getComputedStyle(refs.grid).getPropertyValue('--cell'))||38)+page().gap;
    const before=snapshot();
    const x0=tile.x,y0=tile.y,startX=e.clientX,startY=e.clientY;
    element.classList.add('is-moving');let nextX=x0,nextY=y0;
    const move=m=>{
      nextX=clamp(x0+Math.round((m.clientX-startX)/unit),1,13-tile.cols);
      nextY=clamp(y0+Math.round((m.clientY-startY)/unit),1,40-tile.rows);
      element.style.gridColumn=`${nextX} / span ${tile.cols}`;
      element.style.gridRow=`${nextY} / span ${tile.rows}`;
      element.classList.toggle('collision',!positionClear(tile,nextX,nextY));
    };
    const end=()=>{
      window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
      if(positionClear(tile,nextX,nextY)){tile.x=nextX;tile.y=nextY;page().layout='custom';storeHistory(before);toast(`POSITION SET / COLUMN ${nextX} · ROW ${nextY}`)}
      else toast('THAT SPACE IS OCCUPIED / FRAME RETURNED.');
      renderAll();
    };
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',end,{once:true});window.addEventListener('pointercancel',end,{once:true});
  }
  function findEmptyPositionForArray(placed,cols,rows){for(let y=1;y<40;y++)for(let x=1;x<=13-cols;x++)if(placed.every(t=>!collision(t,{x,y,cols,rows})))return{x,y};return{x:1,y:40};}
  function applyTemplate(key){
    const p=page();const shapes=templates[key];if(!shapes)return;
    const before=snapshot();
    const existing=p.tiles.slice();
    p.tiles=shapes.map((dims,i)=>{
      const tile=existing[i]||newTile(null);
      tile.x=dims[0];tile.y=dims[1];tile.cols=dims[2];tile.rows=dims[3];return tile;
    });
    if(existing.length>shapes.length){ // Preserve all photos and unsaved work.
      for(let i=shapes.length;i<existing.length;i++){
        const t=existing[i];t.cols=Math.min(t.cols,6);const spot=findEmptyPositionForArray(p.tiles,t.cols,t.rows);Object.assign(t,spot);p.tiles.push(t);
      }
    }
    p.layout=key;state.selectedId=p.tiles[0]?.id||null;storeHistory(before);renderAll();
    toast(`${key.toUpperCase()} LAYOUT / Existing photographs preserved.`);
  }
  function renderPresets(){
    $$('.preset-btn',refs.presetList).forEach(btn=>{
      const active=btn.dataset.layout===page().layout;
      btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));
    });
  }
  function renderLibrary(){
    refs.library.replaceChildren();
    state.assets.forEach(a=>{
      const b=el('button','asset');b.title=`Add ${a.name} to page`;b.type='button';
      const im=el('img');im.src=a.src;im.alt=a.name;im.loading='lazy';
      im.addEventListener('error',()=>{im.style.display='none';b.insertBefore(el('span','asset-fallback','IMAGE'),b.firstChild);});
      b.append(im);b.addEventListener('click',()=>addTile(a.id));refs.library.append(b);
    });
  }
  function addTile(assetId=null){
    const before=snapshot();const p=page();const cols=p.tiles.length?4:12,rows=p.tiles.length?4:8;
    const pos=findEmptyPosition(cols,rows);const tile=newTile(assetId,cols,rows,pos.x,pos.y);
    p.tiles.push(tile);p.layout='custom';state.selectedId=tile.id;state.mode='edit';storeHistory(before);renderAll();
    if(assetId)toast('IMAGE ADDED / Use the inspector or drag the blue corner to resize.');
  }
  function selectTile(id){if(state.mode!=='edit')return;state.selectedId=id;$$('.tile',refs.grid).forEach(e=>{const on=e.dataset.tileId===id;e.classList.toggle('selected',on);e.setAttribute('aria-selected',String(on));});renderInspector();}
  function assetFrame(tile,position){
    const frame=el('div','tile-photo-frame');frame.dataset.tileId=tile.id;
    const asset=assetById(tile.assetId);
    if(!asset){const empty=el('div','tile-placeholder');empty.append(el('span','placeholder-symbol','+'),el('span','','CHOOSE AN IMAGE'));frame.appendChild(empty);return frame;}
    const image=el('img');image.src=asset.src;image.alt=tile.alt||asset.name;image.draggable=false;
    image.addEventListener('load',()=>applyPhotoPosition(frame,image,tile));
    image.addEventListener('error',()=>{image.style.display='none';if(!$('.tile-image-failed',frame))frame.appendChild(el('div','tile-image-failed','IMAGE UNAVAILABLE / UPLOAD A LOCAL PHOTO'));});
    const aperture=el('div','photo-aperture');
    aperture.appendChild(image);
    frame.appendChild(aperture);
    if(image.complete&&image.naturalWidth)requestAnimationFrame(()=>applyPhotoPosition(frame,image,tile));
    if(position==='preview')frame.addEventListener('click',()=>openFull(tile));
    return frame;
  }
  function renderGrid(){
    const p=page();refs.grid.replaceChildren();refs.grid.style.setProperty('--gap',p.gap+'px');
    p.tiles.forEach((t,i)=>{
      const tile=el('div','tile'+(state.selectedId===t.id&&state.mode==='edit'?' selected':''));
      tile.dataset.tileId=t.id;tile.style.setProperty('--cols',t.cols);tile.style.setProperty('--rows',t.rows);
      tile.style.gridColumn=`${t.x} / span ${t.cols}`;tile.style.gridRow=`${t.y} / span ${t.rows}`;
      tile.style.setProperty('--tile-aspect',String(t.cols/t.rows));
      tile.setAttribute('aria-selected',String(state.selectedId===t.id));
      const frame=assetFrame(t,state.mode);
      if(state.mode==='edit'){
        frame.addEventListener('click',()=>selectTile(t.id));
        frame.addEventListener('dblclick',e=>{e.stopPropagation();selectTile(t.id);openCrop();});
        const overlay=el('span','tile-overlay');
        tile.append(frame,overlay,el('span','tile-label',`IMAGE ${String(i+1).padStart(2,'0')}`));
        const moveButton=el('button','tile-move','⠿ MOVE');moveButton.type='button';moveButton.setAttribute('aria-label',`Drag image ${i+1} into a grid column or row`);moveButton.title='Drag to another column or row';moveButton.addEventListener('pointerdown',e=>beginMove(e,tile,t));tile.append(moveButton);
        const removeButton=el('button','tile-remove','×');
        removeButton.type='button';removeButton.title='Remove this image from the page';
        removeButton.setAttribute('aria-label',`Remove image ${i+1} from this page`);
        removeButton.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();removeTile(t.id);});
        tile.append(removeButton);
        if(t.assetId){
          const cropNow=el('button','tile-crop-action','✂ CROP PHOTO');
          cropNow.type='button';cropNow.title='Open adjustable crop box';
          cropNow.setAttribute('aria-label',`Crop image ${i+1}`);
          cropNow.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();selectTile(t.id);openCrop();});
          tile.append(cropNow);
        }
        const handle=el('button','resize-handle','↘');handle.type='button';handle.title='Drag to resize image frame';handle.setAttribute('aria-label','Drag to resize image frame');
        handle.addEventListener('pointerdown',e=>beginResize(e,tile,t));tile.append(handle);

      }else tile.append(frame);
      refs.grid.appendChild(tile);
    });
    $('#canvas-page-num').textContent=pageLabel(state.pageIndex);
    $('#page-counter').textContent=`${String(state.pageIndex+1).padStart(2,'0')} / ${String(state.pages.length).padStart(2,'0')}`;
    $('#canvas-image-count').textContent=`${p.tiles.length} IMAGE${p.tiles.length===1?'':'S'} ON THIS PAGE`;
    $('#prev-page-btn').disabled=state.pageIndex===0;
    $('#next-page-btn').disabled=state.pageIndex===state.pages.length-1;
    $('#add-tile-btn').classList.toggle('hidden',state.mode==='preview');
    $('#canvas-helper-text').textContent=state.mode==='edit'?'⠿ MOVE FRAME · ↘ RESIZE FRAME · ✂ CROP PHOTO · × REMOVE':'VISITOR PREVIEW · CLICK AN IMAGE TO VIEW THE UNCROPPED ORIGINAL';
    requestAnimationFrame(resizeGrid);
  }
  function reorderTiles(fromId,toId){if(!fromId||fromId===toId)return;const before=snapshot();const arr=page().tiles;const i=arr.findIndex(x=>x.id===fromId),j=arr.findIndex(x=>x.id===toId);if(i<0||j<0)return;arr.splice(j,0,arr.splice(i,1)[0]);page().layout='custom';storeHistory(before);renderAll();toast('IMAGE ORDER UPDATED');}
  function beginResize(e,element,tile){
    if(state.mode!=='edit')return;
    e.preventDefault();e.stopPropagation();selectTile(tile.id);
    const before=snapshot();const p=page();const base=tile.cols;const baseR=tile.rows;const cell=Number.parseFloat(getComputedStyle(refs.grid).getPropertyValue('--cell'))||38;
    const unit=cell+p.gap;const startX=e.clientX,startY=e.clientY;
    element.classList.add('is-resizing');element.draggable=false;
    const move=m=>{
      const cols=clamp(Math.round(base+(m.clientX-startX)/unit),3,12),rows=clamp(Math.round(baseR+(m.clientY-startY)/unit),3,14);
      if(!positionClear(tile,tile.x,tile.y,cols,rows)){element.classList.add('collision');return;}
      element.classList.remove('collision');tile.cols=cols;tile.rows=rows;
      element.style.gridColumn=`${tile.x} / span ${cols}`;element.style.gridRow=`${tile.y} / span ${rows}`;
      element.style.setProperty('--cols',cols);element.style.setProperty('--rows',rows);element.style.setProperty('--tile-aspect',cols/rows);
      syncAllPhotos();
      const colsOutput=$('#cols-output'),rowsOutput=$('#rows-output');if(colsOutput)colsOutput.textContent=`${cols} / 12`;if(rowsOutput)rowsOutput.textContent=`${rows} / 14`;
      const colInput=$('#cols-input'),rowInput=$('#rows-input');if(colInput)colInput.value=cols;if(rowInput)rowInput.value=rows;
    };
    const end=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);page().layout='custom';storeHistory(before);renderAll();};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',end,{once:true});window.addEventListener('pointercancel',end,{once:true});
  }
  function resizeGrid(){
    if(!refs.grid.isConnected)return;
    const width=refs.grid.clientWidth;const gap=page().gap;
    refs.grid.style.setProperty('--cell',Math.max(10,(width-gap*11)/12)+'px');
    syncAllPhotos();
  }
  function photoMetrics(frame,image,t){
    const fw=frame.clientWidth,fh=frame.clientHeight,nw=image.naturalWidth,nh=image.naturalHeight;
    if(!fw||!fh||!nw||!nh)return null;
    const contain=Math.min(fw/nw,fh/nh),cover=Math.max(fw/nw,fh/nh);
    const scale=(t.fit==='cover'?cover:contain)*(t.fit==='cover'?clamp(t.zoom||1,1,3):1);
    const w=nw*scale,h=nh*scale;
    return{w,h,ox:Math.max(0,(w-fw)/2),oy:Math.max(0,(h-fh)/2)};
  }
  // A crop must keep its actual source-pixel ratio. The gallery grid slot can
  // remain a different aspect ratio, so we center an exact-ratio inner aperture.
  // Neither the square photograph nor its live preview is stretched or cropped
  // again by a rectangular outer grid slot.
  function applyPhotoPosition(frame,image,t){
    const aperture=$('.photo-aperture',frame);
    if(!aperture)return null;
    const fw=frame.clientWidth,fh=frame.clientHeight,nw=image.naturalWidth,nh=image.naturalHeight;
    if(!fw||!fh||!nw||!nh)return null;
    let effective=aperture;
    if(t.fit==='cover'&&t.crop){
      const crop=t.crop;
      const ratio=(nw*crop.w)/(nh*crop.h);
      const aw=Math.min(fw,fh*ratio),ah=aw/ratio;
      Object.assign(aperture.style,{
        width:aw+'px',height:ah+'px',
        left:(fw-aw)/2+'px',top:(fh-ah)/2+'px',
        right:'auto',bottom:'auto'
      });
      const scale=Math.min(aw/(nw*crop.w),ah/(nh*crop.h));
      const w=nw*scale,h=nh*scale;
      Object.assign(image.style,{
        width:w+'px',height:h+'px',left:(-crop.x*w)+'px',
        top:(-crop.y*h)+'px',marginLeft:'0px',marginTop:'0px',
        transform:'none',clipPath:'none',visibility:'visible'
      });
      return{w,h,apertureWidth:aw,apertureHeight:ah};
    }
    Object.assign(aperture.style,{width:'100%',height:'100%',left:'0px',top:'0px',right:'auto',bottom:'auto'});
    image.style.left='50%';image.style.top='50%';image.style.clipPath='none';
    const m=photoMetrics(aperture,image,t);if(!m)return null;
    Object.assign(image.style,{
      width:m.w+'px',height:m.h+'px',
      marginLeft:(m.ox*clamp(t.fx||0,-1,1))+'px',
      marginTop:(m.oy*clamp(t.fy||0,-1,1))+'px',
      transform:'translate(-50%,-50%)',visibility:'visible'
    });
    return m;
  }
  function syncAllPhotos(){
    $$('.tile-photo-frame',refs.grid).forEach(frame=>{
      const t=page().tiles.find(x=>x.id===frame.dataset.tileId),im=$('img',frame);
      if(t&&im&&im.naturalWidth)applyPhotoPosition(frame,im,t);
    });
    if(!refs.cropModal.hidden)syncCropImage();
  }
  function renderInspector(){
    const t=state.mode==='edit'?selected():null,p=page();refs.inspector.replaceChildren();
    if(!t){
      const head=el('div');head.innerHTML='<div class="eyebrow">03 / PAGE SETTINGS</div><h3 class="inspector-title">Page composition</h3><p class="inspector-caption">Arrange the gallery as an adaptive, 12-column editorial grid.</p>';
      refs.inspector.append(head);
      const count=el('div','inspector-section');count.append(el('div','stat-row',undefined));count.firstChild.append(el('span','','CURRENT PAGE'),el('span','',pageLabel(state.pageIndex)));
      const row=el('div','stat-row');row.append(el('span','','IMAGE FRAMES'),el('span','',String(p.tiles.length)));count.append(row);refs.inspector.append(count);
      const section=el('div','inspector-section');section.append(el('label','inspector-label','GRID SPACING'));const gapLabel=el('div','range-head');gapLabel.append(el('span','','GUTTER'),el('span','',p.gap+' PX'));section.append(gapLabel);
      const gap=el('input','form-range');gap.type='range';gap.min=0;gap.max=32;gap.step=1;gap.value=p.gap;let gapBefore=null;gap.addEventListener('pointerdown',()=>{gapBefore=snapshot();});gap.addEventListener('focus',()=>{if(!gapBefore)gapBefore=snapshot();});gap.addEventListener('input',()=>{p.gap=+gap.value;gapLabel.lastChild.textContent=p.gap+' PX';refs.grid.style.setProperty('--gap',p.gap+'px');resizeGrid();});gap.addEventListener('change',()=>{storeHistory(gapBefore);gapBefore=null;});section.append(gap);
      section.append(el('p','tool-tip','Every frame uses the same proportional grid. Change a frame’s width and height independently.'));
      const add=el('button','button-primary inspector-big-button','+ ADD IMAGE FRAME');add.addEventListener('click',()=>addTile());section.append(add);
      if(state.pages.length>1){const remove=el('button','button-secondary inspector-big-button','DELETE THIS PAGE');remove.style.marginTop='10px';remove.addEventListener('click',removePage);section.append(remove);}
      refs.inspector.append(section);return;
    }
    const asset=assetById(t.assetId);
    const head=el('div');head.innerHTML='<div class="eyebrow">03 / IMAGE INSPECTOR</div><h3 class="inspector-title">Frame settings</h3><p class="inspector-caption">Set the size, fit, and crop independently for each photograph.</p>';refs.inspector.append(head);
    const assetSection=el('div','inspector-section');assetSection.append(el('label','inspector-label','SOURCE IMAGE'));
    const select=el('select','form-select');const empty=el('option','','+ NO IMAGE SELECTED');empty.value='';select.append(empty);
    state.assets.forEach(a=>{const o=el('option','',a.name);o.value=a.id;select.append(o);});select.value=t.assetId||'';
    select.addEventListener('change',()=>{const before=snapshot();t.assetId=select.value||null;storeHistory(before);renderGrid();renderInspector();});assetSection.append(select);
    const upload=el('button','button-secondary inspector-big-button','UPLOAD / REPLACE IMAGE');upload.addEventListener('click',()=>{if(embedded){bridgeSend(unifiedCMS?'EDOU_CONTENT_REQUEST_MEDIA':'EDOU_GALLERY_REQUEST_MEDIA',{target:t.id});return;}refs.fileInput.dataset.target=t.id;refs.fileInput.click();});assetSection.append(upload);
    assetSection.append(el('p','tool-tip','Source images are preserved. All crop settings are just viewing instructions.'));
    refs.inspector.append(assetSection);
    const sizeSection=el('div','inspector-section');sizeSection.append(el('label','inspector-label','FRAME DIMENSIONS'));
    function sizeSlider(id,label,key,max){const wrap=el('div','form-field');const title=el('div','range-head');const val=el('span','',`${t[key]} / ${max}`);val.id=key==='cols'?'cols-output':'rows-output';title.append(el('span','',label),val);wrap.append(title);const input=el('input','form-range');input.id=id;input.type='range';input.min=3;input.max=max;input.value=t[key];let sliderBefore=null;input.addEventListener('focus',()=>{sliderBefore=snapshot();});input.addEventListener('pointerdown',()=>{sliderBefore=snapshot();});input.addEventListener('input',()=>{const value=+input.value,cols=key==='cols'?value:t.cols,rows=key==='rows'?value:t.rows;if(!positionClear(t,t.x,t.y,cols,rows)){input.value=t[key];toast('RESIZE BLOCKED / ANOTHER IMAGE OCCUPIES THAT SPACE');return;}t[key]=value;val.textContent=`${t[key]} / ${max}`;const tile=$(`.tile[data-tile-id="${t.id}"]`,refs.grid);if(tile){tile.style.setProperty('--'+key,t[key]);tile.style.setProperty('--tile-aspect',t.cols/t.rows);tile.style.gridColumn=`${t.x} / span ${t.cols}`;tile.style.gridRow=`${t.y} / span ${t.rows}`;}page().layout='custom';syncAllPhotos();});input.addEventListener('change',()=>{storeHistory(sliderBefore);sliderBefore=snapshot();renderPresets();});wrap.append(input);sizeSection.append(wrap);}
    sizeSlider('cols-input','WIDTH / GRID COLUMNS','cols',12);sizeSlider('rows-input','HEIGHT / GRID ROWS','rows',14);
    const posSec=el('div','inspector-section');posSec.append(el('label','inspector-label','ALIGN IMAGE FRAME'));
    const pad=el('div','align-pad');
    for(const direction of ['up','left','center','right','down']){
      const label=direction==='center'?'Center in gallery':'Align '+direction+' to closest adjacent image edge, or page edge';
      const button=el('button','align-direction align-'+direction);
      button.type='button';button.title=label;button.setAttribute('aria-label',label);
      button.innerHTML=alignSymbol(direction)+`<span>${direction.toUpperCase()}</span>`;
      button.addEventListener('click',()=>alignTile(t,direction));pad.append(button);
    }
    posSec.append(pad);
    posSec.append(el('p','tool-tip',`CURRENT / COLUMN ${t.x}, ROW ${t.y}. Align to the closest photo edge; if none exists in that direction, align toward the page edge. To freely move a frame, drag ⠿ MOVE on the photograph.`));
    sizeSection.append(posSec);
    sizeSection.append(el('div','inspector-info',`FRAME RATIO / ${t.cols}:${t.rows} — Resizes proportionally with screen width. Images themselves are never stretched.`));refs.inspector.append(sizeSection);
    const fitSection=el('div','inspector-section');fitSection.append(el('label','inspector-label','IMAGE DISPLAY'));
    const segment=el('div','segmented');for(const [value,label] of [['contain','FIT / NO CROP'],['cover','CROP / FILL']]){const b=el('button',t.fit===value?'active':'',label);b.setAttribute('aria-pressed',String(t.fit===value));b.addEventListener('click',()=>{const before=snapshot();t.fit=value;if(value==='contain')t.zoom=1;storeHistory(before);renderGrid();renderInspector();});segment.append(b);}fitSection.append(segment);
    fitSection.append(el('p','tool-tip','Fit shows the entire artwork; Crop fills your chosen frame. In both cases, clicking the photograph on the public gallery can show the original.'));
    const crop=el('button','button-primary inspector-big-button','✂ OPEN CROP BOX EDITOR ↗');crop.addEventListener('click',openCrop);fitSection.append(crop);refs.inspector.append(fitSection);
    const capSection=el('div','inspector-section');capSection.append(el('label','inspector-label','IMAGE DESCRIPTION / ALT TEXT'));
    const alt=el('textarea','form-textarea');alt.value=t.alt||asset?.name||'';alt.placeholder='Describe the photograph';let altBefore=null;alt.addEventListener('focus',()=>{altBefore=snapshot();});alt.addEventListener('input',()=>{t.alt=alt.value;});alt.addEventListener('change',()=>{storeHistory(altBefore);altBefore=snapshot();});capSection.append(alt);
    capSection.append(el('label','inspector-label','IMAGE ORDER'));
    const actions=el('div','inspector-buttons');
    const moveLeft=el('button','','← EARLIER'),moveRight=el('button','','LATER →');
    const full=el('button','','VIEW ORIGINAL');
    const remove=el('button','remove-photo-button','× REMOVE IMAGE FROM THIS PAGE');
    const clear=el('button','clear-photo-button','CLEAR PHOTO · KEEP EMPTY FRAME');
    moveLeft.addEventListener('click',()=>moveTile(-1));moveRight.addEventListener('click',()=>moveTile(1));
    full.addEventListener('click',()=>openFull(t));full.disabled=!t.assetId;
    remove.addEventListener('click',()=>removeTile(t.id));
    clear.addEventListener('click',()=>{if(!t.assetId)return;const before=snapshot();t.assetId=null;t.fit='contain';t.zoom=1;t.fx=0;t.fy=0;t.alt='';storeHistory(before);renderAll();toast('PHOTO CLEARED / Empty frame retained; source remains in library.');});
    clear.disabled=!t.assetId;
    actions.append(moveLeft,moveRight,full,remove,clear);capSection.append(actions);
    capSection.append(el('p','tool-tip','Remove image deletes its frame from this page only. Clear photo keeps the empty frame. Both actions preserve the source photo in the media library.'));
    refs.inspector.append(capSection);
  }
  function removeTile(id){
    const p=page();const index=p.tiles.findIndex(t=>t.id===id);
    if(index<0)return;
    const before=snapshot();p.tiles.splice(index,1);p.layout='custom';
    state.selectedId=p.tiles[Math.min(index,p.tiles.length-1)]?.id||null;
    storeHistory(before);renderAll();toast('IMAGE REMOVED FROM THIS PAGE / Original remains in Media Library.');
  }
  function moveTile(dir){const a=page().tiles;const i=a.findIndex(t=>t.id===state.selectedId);if(i<0||i+dir<0||i+dir>=a.length)return;const before=snapshot();const tmp=a[i];a[i]=a[i+dir];a[i+dir]=tmp;page().layout='custom';storeHistory(before);renderAll();}
  function removePage(){if(state.pages.length<=1)return;const before=snapshot();state.pages.splice(state.pageIndex,1);state.pageIndex=clamp(state.pageIndex,0,state.pages.length-1);state.selectedId=page().tiles[0]?.id||null;storeHistory(before);renderAll();toast('PAGE REMOVED');}
  function renderMode(){
    refs.work.classList.toggle('preview',state.mode==='preview');refs.canvasWrap.classList.toggle('mobile',state.device==='mobile');
    for(const [id,match] of [['edit-mode-btn',state.mode==='edit'],['preview-mode-btn',state.mode==='preview'],['desktop-btn',state.device==='desktop'],['mobile-btn',state.device==='mobile']]){$('#'+id).classList.toggle('active',match);$('#'+id).setAttribute('aria-pressed',String(match));}
    $('#layout-hint').textContent=state.device==='mobile'?'ADAPTIVE MOBILE':'12-COLUMN GRID';
  }
  function renderAll(){renderMode();renderPages();renderPresets();renderGrid();renderInspector();renderLibrary();updateHistoryButtons();}
  /* Crop-box editor: adjustable X and Y boundaries plus exact aspect presets.
     The crop is non-destructive and maps onto the image source. */
  function openCrop(){
    const t=selected();if(!t||!imgOf(t)){toast('SELECT AN IMAGE FIRST');return;}
    cropReturnFocus=document.activeElement;
    state.cropOrigin={fit:t.fit,zoom:t.zoom,fx:t.fx,fy:t.fy,rows:t.rows,cols:t.cols,crop:t.crop?{...t.crop}:null};state.cropId=t.id;
    if(t.fit==='contain')t.fit='cover';
    if(!t.crop)t.crop={x:0.07,y:0.07,w:0.86,h:0.86};
    $('#crop-fit').value=t.fit;
    refs.cropImage.src=imgOf(t);refs.cropImage.alt=t.alt||assetById(t.assetId)?.name||'Original photograph';
    refs.cropPreviewImage.src=imgOf(t);refs.cropPreviewImage.alt='Live crop result';
    refs.cropModal.hidden=false;refs.cropModal.setAttribute('aria-hidden','false');
    requestAnimationFrame(()=>{syncCropImage();$('#crop-save').focus();});
  }
  function cropTile(){return page().tiles.find(x=>x.id===state.cropId)||null;}
  function cropGeometry(){
    const t=cropTile(),im=refs.cropImage;if(!t||!im.naturalWidth||!im.naturalHeight)return null;
    const W=refs.cropSource.clientWidth,H=refs.cropSource.clientHeight;if(W<=0||H<=0)return null;
    const crop=t.crop||{x:0,y:0,w:1,h:1};
    return{W,H,x:crop.x*W,y:crop.y*H,w:crop.w*W,h:crop.h*H};
  }
  function syncCropImage(){
    if(refs.cropModal.hidden)return;
    const t=cropTile(),im=refs.cropImage;if(!t)return;
    const slot=refs.cropSourceSlot;
    if(im.naturalWidth&&slot.clientWidth&&slot.clientHeight){
      const aspect=im.naturalWidth/im.naturalHeight;
      const width=Math.max(1,Math.min(slot.clientWidth,slot.clientHeight*aspect));
      refs.cropSource.style.width=width+'px';refs.cropSource.style.height=(width/aspect)+'px';
    }
    refs.cropSource.classList.toggle('is-fit',t.fit==='contain');
    const g=cropGeometry();refs.cropSelection.hidden=t.fit==='contain'||!g;
    if(g&&!refs.cropSelection.hidden){
      Object.assign(refs.cropSelection.style,{left:g.x+'px',top:g.y+'px',width:g.w+'px',height:g.h+'px'});
      for (const side of ['n','s','e','w']) {
        const atEdge = side==='n' ? g.y<=1.5 : side==='s' ? g.y+g.h>=g.H-1.5 : side==='w' ? g.x<=1.5 : g.x+g.w>=g.W-1.5;
        refs.cropSelection.classList.toggle('touching-'+side,atEdge);
      }
    }
    const preview=refs.cropPreviewWindow;preview.style.aspectRatio=String(t.cols/t.rows);
    if(refs.cropPreviewImage.complete&&refs.cropPreviewImage.naturalWidth)applyPhotoPosition(preview,refs.cropPreviewImage,t);
    const mode=$('#crop-fit');if(mode.value!==t.fit)mode.value=t.fit;
    const selection=t.crop||{w:1,h:1};
    $('#crop-size-readout').textContent = t.fit==='contain' ? 'FULL PHOTO / ORIGINAL RATIO' :
      `SELECTED CROP · ${Math.round(selection.w*100)}% WIDTH × ${Math.round(selection.h*100)}% HEIGHT`;
    const actualAspect=(im.naturalWidth*selection.w)/(im.naturalHeight*selection.h);
    $$('.crop-ratio-preset').forEach(button=>{
      const active=t.fit==='cover'&&Number.isFinite(actualAspect)&&Math.abs(actualAspect-Number(button.dataset.ratio))<0.016;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    $('#crop-result-note').textContent=t.fit==='contain'
      ?'FIT MODE / Entire source photograph remains visible. Switch to Free crop to select an area.'
      :'BLUE BOX / Drag edges for free X/Y size, or hold Ctrl to scale proportionally. The crop can slide along an edge until the photograph bounds are reached.';
    $$('.tile-photo-frame',refs.grid).forEach(frame=>{if(frame.dataset.tileId===t.id){const photo=$('img',frame);if(photo?.naturalWidth)applyPhotoPosition(frame,photo,t);}});
  }
  function setCropRect(x,y,w,h){
    const t=cropTile(),g=cropGeometry();if(!t||!g)return;
    const minW=Math.min(g.W,g.W*.1),minH=Math.min(g.H,g.H*.1);
    const cw=clamp(w,minW,g.W),ch=clamp(h,minH,g.H);
    const cx=clamp(x,0,g.W-cw),cy=clamp(y,0,g.H-ch);
    t.crop={x:cx/g.W,y:cy/g.H,w:cw/g.W,h:ch/g.H};t.fit='cover';syncCropImage();
  }
  function frameAspect(t){
    const frame=$(`.tile[data-tile-id="${t.id}"] .tile-photo-frame`,refs.grid);
    if(frame&&frame.clientWidth&&frame.clientHeight)return frame.clientWidth/frame.clientHeight;
    const cell=Number.parseFloat(getComputedStyle(refs.grid).getPropertyValue('--cell'))||38;
    const gap=page().gap;
    return (t.cols*(cell+gap)-gap)/(t.rows*(cell+gap)-gap);
  }
  function applyCropAspect(ratio){
    const t=cropTile(),im=refs.cropImage;if(!t||!im.naturalWidth||!im.naturalHeight||!Number.isFinite(ratio)||ratio<=0)return;
    const old=t.crop||{x:0,y:0,w:1,h:1};
    t.fit='cover';
    let w=old.w,h=old.h;
    const norm=ratio*im.naturalHeight/im.naturalWidth;
    // Aspect refers to the visible crop in source-pixel coordinates.
    if(w/h>norm)w=h*norm;else h=w/norm;
    const cx=old.x+old.w/2,cy=old.y+old.h/2;
    setCropRect((cx-w/2)*refs.cropSource.clientWidth,(cy-h/2)*refs.cropSource.clientHeight,w*refs.cropSource.clientWidth,h*refs.cropSource.clientHeight);
    toast('CROP RATIO APPLIED / Box edges remain independently adjustable.');
  }
  function revertOriginalRatio(){
    const t=cropTile(),im=refs.cropImage;if(!t||!im.naturalWidth||!im.naturalHeight)return;
    const cell=Number.parseFloat(getComputedStyle(refs.grid).getPropertyValue('--cell'))||38;
    const gap=page().gap,fw=t.cols*(cell+gap)-gap;
    const need=fw*im.naturalHeight/im.naturalWidth;
    const desired=clamp(Math.round((need+gap)/(cell+gap)),3,14);
    if(positionClear(t,t.x,t.y,t.cols,desired)){t.rows=desired;toast('ORIGINAL PHOTO PROPORTIONS RESTORED / Frame updated.');}
    else toast('ORIGINAL PHOTO RESTORED / Frame size unchanged because a neighboring photo blocks it.');
    t.crop=null;t.fit='contain';t.zoom=1;t.fx=0;t.fy=0;
    syncCropImage();
  }
  function closeCrop(save){
    if(refs.cropModal.hidden)return;
    const t=cropTile();
    if(t&&state.cropOrigin){
      if(!save)Object.assign(t,state.cropOrigin);
      else{const final={fit:t.fit,zoom:t.zoom,fx:t.fx,fy:t.fy,crop:t.crop?{...t.crop}:null,rows:t.rows,cols:t.cols};
        Object.assign(t,state.cropOrigin);const before=snapshot();Object.assign(t,final);storeHistory(before);}
    }
    refs.cropModal.hidden=true;refs.cropModal.setAttribute('aria-hidden','true');
    state.cropId=null;state.cropOrigin=null;cropDrag=null;
    renderGrid();renderInspector();
    if(cropReturnFocus?.isConnected)cropReturnFocus.focus();
    if(save)toast('CROP BOX APPLIED / Original photo preserved.');
  }
  function beginCropDrag(e){
    if(e.button!==0&&e.pointerType==='mouse')return;
    const t=cropTile(),g=cropGeometry();if(!t||t.fit!=='cover'||!g)return;
    e.preventDefault();
    const corner=e.target.closest('[data-corner]')?.dataset.corner||null;
    const side=e.target.closest('[data-side]')?.dataset.side||null;
    cropDrag={pointerId:e.pointerId,x:e.clientX,y:e.clientY,sourceLeft:refs.cropSource.getBoundingClientRect().left,sourceTop:refs.cropSource.getBoundingClientRect().top,handle:corner||side||'move',ctrlAtStart:e.ctrlKey||e.metaKey,initial:{...g}};
    refs.cropSelection.setPointerCapture(e.pointerId);
  }
  function cropPointerMove(e){
    if(!cropDrag||cropDrag.pointerId!==e.pointerId)return;
    const g=cropDrag.initial,dx=e.clientX-cropDrag.x,dy=e.clientY-cropDrag.y,h=cropDrag.handle;
    const ctrl=(e.ctrlKey||e.metaKey||cropDrag.ctrlAtStart);
    if(ctrl){
      // Ctrl + drag: uniform scaling around the original selection center.
      // On corners/edges, drag away from the center to grow the crop.
      // From the interior, drag down/right to grow and up/left to shrink.
      const cx=g.x+g.w/2,cy=g.y+g.h/2;
      const vx=cropDrag.x-cx-cropDrag.sourceLeft,vy=cropDrag.y-cy-cropDrag.sourceTop;
      const radius2=vx*vx+vy*vy;
      let scale;
      if(h!=='move'&&radius2>16){
        scale=((vx+dx)*vx+(vy+dy)*vy)/radius2;
      }else{
        scale=1+(dx+dy)/Math.max(g.w,g.h);
      }
      // Allow the box to keep expanding even after its first edge reaches
      // the image boundary. Once pinned, setCropRect slides the selection
      // across the photo until the available free space is exhausted.
      const maxScale=Math.min(g.W/g.w,g.H/g.h);
      const minScale=Math.min(maxScale,Math.max(.1*g.W/g.w,.1*g.H/g.h));
      scale=clamp(scale,minScale,maxScale);
      setCropRect(cx-(g.w*scale)/2,cy-(g.h*scale)/2,g.w*scale,g.h*scale);
      return;
    }
    let x=g.x,y=g.y,w=g.w,height=g.h;
    if(h==='move'){x+=dx;y+=dy;}
    else{
      if(h.includes('w')){x+=dx;w-=dx;}else if(h.includes('e'))w+=dx;
      if(h.includes('n')){y+=dy;height-=dy;}else if(h.includes('s'))height+=dy;
      const minW=g.W*.1,minH=g.H*.1;
      if(w<minW){if(h.includes('w'))x-=minW-w;w=minW;}
      if(height<minH){if(h.includes('n'))y-=minH-height;height=minH;}
      if(x<0){if(h.includes('w'))w+=x;x=0;}
      if(y<0){if(h.includes('n'))height+=y;y=0;}
      if(x+w>g.W)w=g.W-x;
      if(y+height>g.H)height=g.H-y;
    }
    setCropRect(x,y,w,height);
  }
  function cropPointerEnd(e){
    if(!cropDrag)return;
    if(e&&e.pointerId!==cropDrag.pointerId)return;
    cropDrag=null;
  }
  function openFull(t){
    const a=assetById(t?.assetId);if(!a)return;
    refs.fullModal.hidden=false;refs.fullModal.setAttribute('aria-hidden','false');refs.fullImage.src=a.src;refs.fullImage.alt=t.alt||a.name;$('#full-caption').textContent=t.alt||a.name;
    $('#full-close').focus();
  }
  function closeFull(){refs.fullModal.hidden=true;refs.fullModal.setAttribute('aria-hidden','true');refs.fullImage.removeAttribute('src');}
  function uploadFiles(files){
    if(embedded)return toast('USE THE DECAP MEDIA LIBRARY TO UPLOAD FILES.');
    if(!files?.length)return;
    const target=refs.fileInput.dataset.target;
    const valid=[...files].filter(f=>f.type.startsWith('image/'));
    if(!valid.length)return toast('PLEASE SELECT JPG, PNG, WEBP OR ANOTHER IMAGE FILE.');
    const before=snapshot();
    const newAssets=valid.map(f=>({id:uid(),name:f.name,src:URL.createObjectURL(f),local:true}));
    state.assets.push(...newAssets);
    if(target){const tile=page().tiles.find(x=>x.id===target);if(tile)tile.assetId=newAssets[0].id;
      newAssets.slice(1).forEach(a=>{const pos=findEmptyPosition(4,4);page().tiles.push(newTile(a.id,4,4,pos.x,pos.y));});}
    else newAssets.forEach(a=>{const pos=findEmptyPosition(4,4);page().tiles.push(newTile(a.id,4,4,pos.x,pos.y));});
    refs.fileInput.dataset.target='';refs.fileInput.value='';state.selectedId=page().tiles[page().tiles.length-1]?.id||null;page().layout='custom';
    storeHistory(before);renderAll();toast(`${newAssets.length} PHOTO${newAssets.length>1?'S':''} ADDED / Preview-only until integrated with Decap CMS.`);
  }
  function exportData(){
    const pages=state.pages.map((p,i)=>({id:p.id,order:i+1,layout:p.layout,gap:p.gap,items:p.tiles.map((t,j)=>({order:j+1,x:t.x,y:t.y,crop:t.crop?{...t.crop}:null,src:(assetById(t.assetId)?.local?`LOCAL_PREVIEW_ONLY/${assetById(t.assetId)?.name}`:(assetById(t.assetId)?.publishSrc||imgOf(t)||'')),alt:t.alt||assetById(t.assetId)?.name||'',cols:t.cols,rows:t.rows,fit:t.fit,zoom:+t.zoom.toFixed(2),fx:+t.fx.toFixed(3),fy:+t.fy.toFixed(3)}))}));
    const data={schema:'edou-gallery-layout-draft-v7',prototype:true,note:'Local preview uploads are not hosted. Before publishing, upload them through Decap CMS; filenames marked LOCAL_PREVIEW_ONLY must be replaced with their actual public URLs.',project:'kintsugi-d',pages};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download='EDOU-kintsugi-layout-draft.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast('LAYOUT JSON EXPORTED / No GitHub changes were made.');
  }
  // Wire controls
  $('#crop-selected-btn').addEventListener('click',openCrop);
  $('#undo-btn').addEventListener('click',undo);$('#redo-btn').addEventListener('click',redo);
  $('#tidy-grid-btn').addEventListener('click',reArrange);
  $('#add-page-btn').addEventListener('click',addPage);
  $('#add-tile-btn').addEventListener('click',()=>addTile());
  $('#prev-page-btn').addEventListener('click',()=>setPage(state.pageIndex-1));
  $('#next-page-btn').addEventListener('click',()=>setPage(state.pageIndex+1));
  $$('.preset-btn').forEach(b=>b.addEventListener('click',()=>applyTemplate(b.dataset.layout)));
  $('#upload-label-btn').addEventListener('click',()=>{
    if(embedded){bridgeSend(unifiedCMS?'EDOU_CONTENT_REQUEST_MEDIA':'EDOU_GALLERY_REQUEST_MEDIA',{target:null});return;}
    refs.fileInput.dataset.target='';refs.fileInput.click();
  });
  refs.fileInput.addEventListener('change',()=>uploadFiles(refs.fileInput.files));
  $('#export-btn').addEventListener('click',exportData);
  $('#edit-mode-btn').addEventListener('click',()=>{state.mode='edit';state.selectedId=page().tiles[0]?.id||null;renderAll();});
  $('#preview-mode-btn').addEventListener('click',()=>{state.mode='preview';state.selectedId=null;renderAll();});
  $('#desktop-btn').addEventListener('click',()=>{state.device='desktop';renderAll();});
  $('#mobile-btn').addEventListener('click',()=>{state.device='mobile';renderAll();});
  $('#crop-close').addEventListener('click',()=>closeCrop(false));
  $('#crop-cancel').addEventListener('click',()=>closeCrop(false));
  $('#crop-save').addEventListener('click',()=>closeCrop(true));
  $('#crop-reset').addEventListener('click',()=>{const t=cropTile();if(!t)return;t.fit='cover';t.crop={x:0.07,y:0.07,w:0.86,h:0.86};t.zoom=1;t.fx=0;t.fy=0;syncCropImage();});
  $('#crop-match-grid').addEventListener('click',()=>{const t=cropTile();if(t)applyCropAspect(frameAspect(t));});
  $$('.crop-ratio-preset').forEach(button=>button.addEventListener('click',()=>{
    applyCropAspect(Number(button.dataset.ratio));
  }));
  const customRatioValid=(v)=>Number.isInteger(v)&&v>=1&&v<=10;
  $('#crop-ratio-apply').addEventListener('click',()=>{
    const w=Number($('#crop-ratio-width').value),h=Number($('#crop-ratio-height').value);
    if(!customRatioValid(w)||!customRatioValid(h)){
      toast('CUSTOM RATIO / Enter whole numbers from 1 to 10 for both width and height.');
      return;
    }
    applyCropAspect(w/h);
  });
  $('#crop-revert-original').addEventListener('click',revertOriginalRatio);
  $('#crop-fit').addEventListener('change',e=>{const t=cropTile();if(!t)return;t.fit=e.target.value;if(t.fit==='cover'&&!t.crop)t.crop={x:.07,y:.07,w:.86,h:.86};syncCropImage();});
  $('#crop-match-frame').addEventListener('click',()=>{const t=cropTile(),im=refs.cropImage;if(!t?.crop||!im.naturalWidth||!im.naturalHeight)return;const desired=Math.round(t.cols*(im.naturalHeight*t.crop.h)/(im.naturalWidth*t.crop.w));const nextRows=clamp(desired,2,14);if(positionClear(t,t.x,t.y,t.cols,nextRows)){t.rows=nextRows;syncCropImage();toast('FRAME HEIGHT MATCHED TO CROP / No image stretching');}else toast('FRAME CANNOT EXPAND / Another image occupies the space.');});
  refs.cropImage.addEventListener('load',syncCropImage);
  refs.cropPreviewImage.addEventListener('load',syncCropImage);
  refs.cropSelection.addEventListener('pointerdown',beginCropDrag);
  refs.cropSelection.addEventListener('pointermove',cropPointerMove);
  refs.cropSelection.addEventListener('pointerup',cropPointerEnd);
  refs.cropSelection.addEventListener('pointercancel',cropPointerEnd);
  $('#full-close').addEventListener('click',closeFull);
  refs.cropModal.addEventListener('click',e=>{if(e.target===refs.cropModal)closeCrop(false);});
  refs.fullModal.addEventListener('click',e=>{if(e.target===refs.fullModal)closeFull();});
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
      if(e.target?.closest('input,textarea,[contenteditable=true]'))return;
      e.preventDefault();if(e.key.toLowerCase()==='y'||e.shiftKey)redo();else undo();return;
    }
    if(e.key==='Escape'){
      if(!refs.cropModal.hidden){closeCrop(false);e.preventDefault();return;}
      if(!refs.fullModal.hidden){closeFull();e.preventDefault();return;}
    }
    if(state.mode==='preview'&&refs.fullModal.hidden&&refs.cropModal.hidden){
      if(e.key==='ArrowRight')setPage(state.pageIndex+1);
      if(e.key==='ArrowLeft')setPage(state.pageIndex-1);
    }
  });
  const observer=new ResizeObserver(()=>resizeGrid());observer.observe(refs.grid);
  window.addEventListener('resize',()=>{resizeGrid();if(!refs.cropModal.hidden)syncCropImage();});
  if(embedded){
    $('.local-badge').textContent='DECAP CONNECTED / PUBLISH IN CMS';
    $('.library-help').textContent='Choose an existing photograph below, or click + UPLOAD to open the Decap media library. Changes sync to your CMS draft; publish from Decap when done.';
    $('#export-btn').textContent='EXPORT JSON BACKUP ↗';
    $('#export-btn').title='Optional backup file only. Publishing happens through Decap.';
  }
  // V8 unified content editing; no linked / pop-up Gallery Studio.
  function showProjectMetadata(){
    const p=studioProjects[activeStudioProject];
    $('#project-picker').replaceChildren(...studioProjects.map((q,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=(i+1).toString().padStart(2,'0')+' / '+q.title;return option;}));
    $('#project-picker').value=String(activeStudioProject);
    for(const key of ['title','category','year','description','stage','note','shop']){
      const e=$('#content-'+key);if(e){if(key==='stage' && p[key] && ![...e.options].some(o=>o.value===p[key])){const o=document.createElement('option');o.value=p[key];o.textContent=p[key];e.appendChild(o);}e.value=p[key]||'';}
    }
    $('#content-available').checked=!!p.available;
    $('#content-diagram').value=p.diagram||'abstract';
    $('#content-x').value=String(p.x??50);
    $('#content-y').value=String(p.y??50);
    updateLiveContent();
  }
  function updateLiveContent(){
    const p=studioProjects[activeStudioProject];
    $('.side-head h2').textContent=p.title||'Untitled Project';
    $('.project-tag').textContent=(p.category||'DESIGN PROJECT').toUpperCase();
    $('.page-paper h1').textContent=p.title||'Untitled Project';
    $('.page-description').textContent=p.description||'';
    $('#page-meta').textContent=(p.category||'PROJECT').toUpperCase()+' / '+(p.year||'');
    $('#live-studio-note').textContent=p.note||'—';
    $('#live-studio-status').textContent=p.stage||'—';
    const shop=$('#live-project-shop');
    const safe=/^https:\/\//i.test(p.shop||'');
    shop.hidden=!p.available||!safe;
    if(!shop.hidden){shop.href=p.shop;shop.textContent='VIEW PROJECT / SHOP ↗';}
    else shop.removeAttribute('href');
  }
  function loadStudioProject(index){
    const next=Number(index);
    if(!Number.isInteger(next)||next===activeStudioProject||!studioProjects[next])return;
    studioLayouts.set(activeStudioProject,snapshotStudio());
    activeStudioProject=next;
    if(unifiedCMS && !studioLayouts.has(next)){
      activeStudioProject=next;
      importOtherProject(next);
    }
    const saved=studioLayouts.get(next)||{pages:[newPage(1)],assets:[],pageIndex:0,selectedId:null,arrangementCycle:0};
    state.pages=JSON.parse(JSON.stringify(saved.pages));
    state.assets=saved.assets.slice();
    state.pageIndex=saved.pageIndex;
    state.selectedId=saved.selectedId;
    state.arrangementCycle=saved.arrangementCycle;
    undoStack.length=0;redoStack.length=0;
    showProjectMetadata();renderAll();
    $('.workspace-canvas').scrollTop=0;
    toast('PROJECT LOADED / Text and gallery can be edited together.');
  }
  $('#project-picker').addEventListener('change',e=>loadStudioProject(e.target.value));
  $('#new-project-btn').addEventListener('click',()=>{
    const num=studioProjects.length+1;
    studioProjects.push({slug:'new-project-'+num,diagram:'abstract',x:50,y:50,title:'Untitled Project '+num,category:'Design project',year:'2026',stage:'Concept',description:'',note:'',shop:'',available:false});
    if(unifiedCMS){originals.push({slug:'new-project-'+num,diagram:'abstract',x:50,y:50,images:[]});}
    loadStudioProject(studioProjects.length-1);
    informParent();
    $('#content-title').focus();$('#content-title').select();
  });
  for(const key of ['title','category','year','description','stage','note','shop']){
    const e=$('#content-'+key);if(!e)continue;
    e.addEventListener('input',()=>{studioProjects[activeStudioProject][key]=e.value;updateLiveContent();informParent();});
    e.addEventListener('change',()=>{studioProjects[activeStudioProject][key]=e.value;updateLiveContent();if(key==='title')showProjectMetadata();informParent();});
  }
  $('#content-diagram').addEventListener('change',e=>{studioProjects[activeStudioProject].diagram=e.target.value;informParent();});
  for(const [key,min,max] of [['x',10,90],['y',12,87]]){
    const el=$('#content-'+key);
    el.addEventListener('change',()=>{const n=Number(el.value);const value=clamp(Number.isFinite(n)?Math.round(n):50,min,max);studioProjects[activeStudioProject][key]=value;el.value=String(value);informParent();});
  }
  $('#content-available').addEventListener('change',e=>{studioProjects[activeStudioProject].available=e.target.checked;updateLiveContent();informParent();});
  // Attach a full project/text export to the existing Export Draft control.
  $('#export-btn').removeEventListener('click',exportData);
  // The original handler remains for backwards-compatible gallery backup; V8 also
  // exposes an independent full-project export through a separate user action.
  const fullExport=document.createElement('button');
  fullExport.type='button';fullExport.className='button-secondary';fullExport.textContent='EXPORT BACKUP ↗';fullExport.id='export-all-projects';
  fullExport.title='Download text and layouts as an offline draft; not a live publication.';
  $('#export-btn').before(fullExport);
  fullExport.addEventListener('click',()=>{
    studioLayouts.set(activeStudioProject,snapshotStudio());
    const projects=studioProjects.map((p,i)=>({ ...p,gallery_pages:(studioLayouts.get(i)?.pages||[]).map((g,j)=>({name:g.name||'PAGE '+(j+1),order:j+1,layout:g.layout,gap:g.gap,items:(g.tiles||[]).map((t,k)=>{
      const asset=(studioLayouts.get(i)?.assets||[]).find(a=>a.id===t.assetId);
      return {order:k+1,src:asset?.publishSrc||asset?.src||'',alt:t.alt||asset?.name||'',x:t.x,y:t.y,cols:t.cols,rows:t.rows,fit:t.fit,crop:t.crop||null};
    })}))}));
    const blob=new Blob([JSON.stringify({schema:'edou-unified-boh-v8-draft',prototype:true,projects},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='EDOU_content_and_galleries_draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
    toast('ALL PROJECTS DRAFT EXPORTED / No website changes made.');
  });
  showProjectMetadata();
  renderAll();
})();

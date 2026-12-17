const wall=document.createElement('div');
wall.className='wall';
const side=124;
let wallKey='', layout, camera;

function shuffled(items) {
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

// 共享图片是一条边。优先把收录选择少、尚未展示的 Channel 放在图片两侧。
function imageChains(photos,owners) {
  const edges=photos.filter(p=>owners.get(p.id).length>1);
  const degree=new Map(), visits=new Map();
  for(const p of edges)for(const c of owners.get(p.id))degree.set(c,(degree.get(c)||0)+1);
  const rank=c=>(visits.get(c)||0)*100+degree.get(c);
  const choices=p=>[...owners.get(p.id)].sort((a,b)=>rank(a)-rank(b));
  const chains=[];
  while(edges.length) {
    const photo=edges.shift();
    const [a,b]=choices(photo);
    const chain=[a,photo,b];
    // 连续两条边共用中间的 Channel：A — 图 — B — 图 — C。
    for(const node of [b,a]) {
      const index=edges.findIndex(p=>owners.get(p.id).includes(node) &&
        owners.get(p.id).some(c=>c!==a&&c!==b&&!visits.has(c)));
      if(index<0)continue;
      const next=edges.splice(index,1)[0];
      const end=choices(next).find(c=>c!==a&&c!==b);
      if(node===b)chain.push(next,end);
      else chain.unshift(end,next);
      break;
    }
    for(const c of chain)if(c.kind==='channel')visits.set(c,(visits.get(c)||0)+1);
    chains.push(chain);
  }
  // 多于两个收录者时，未出现的分支仍然通过同一张图片连回去。
  for(const c of state.channels) {
    if(visits.has(c))continue;
    const first=photos.find(p=>owners.get(p.id).includes(c));
    if(!first)continue;
    const shared=photos.find(p=>owners.get(p.id).length>1&&owners.get(p.id).includes(c));
    chains.push(shared?[c,shared,choices(shared).find(other=>other!==c)]:[c]);
  }
  return chains;
}

async function buildWall(photos,owners) {
  const ratios=new Map();
  await Promise.all(photos.map(async p=>{
    const image=new Image();
    image.src=asset(p.image||media(p));
    if(!image.complete)await new Promise(resolve=>image.onload=image.onerror=resolve);
    ratios.set(p.id,image.naturalHeight?image.naturalWidth/image.naturalHeight:1);
  }));
  const chains=imageChains(photos,owners);
  const pool=shuffled(photos.filter(p=>owners.get(p.id).length<2));
  if(!chains.length)chains.push([pool.shift()]);
  const width=(b,h)=>(ratios.get(b.id)||1)*h;
  // 先留出各节点两边的收录图片，其余独立图片填入行间。
  const rows=chains.map(chain=>{
    const tiles=[...chain];
    for(const end of [chain[0],chain.at(-1)]) {
      const i=pool.findIndex(p=>owners.get(p.id).includes(end));
      if(i<0)continue;
      const photo=pool.splice(i,1)[0];
      if(end===chain[0]&&tiles[0]===end)tiles.unshift(photo);
      else tiles.push(photo);
    }
    const pair=chain.length>1;
    const pivot=pair?chain[1]:chain[0];
    let x=-width(pivot,side)/2;
    for(const t of tiles) {
      if(t===pivot)break;
      x-=width(t,side);
    }
    return {tiles,x,h:side,chain};
  });
  // 主链在首屏。相邻链之间放一行较大的图片，保持 Channel 彼此分开。
  const ordered=[];
  rows.forEach((row,i)=>i%2?ordered.unshift(row):ordered.push(row));
  const bands=[];
  const random=shuffled(photos.filter(p=>owners.get(p.id).length<2));
  function fillRow(neighbors,excluded=[]) {
    const tiles=[];
    const h=164;
    let w=0;
    while(w<680) {
      const i=pool.findIndex(p=>owners.get(p.id).some(c=>neighbors.includes(c)));
      let p=pool.splice(i<0?0:i,1)[0];
      if(!p) {
        const j=random.findIndex(b=>!excluded.includes(b)&&!tiles.includes(b));
        if(j<0)break;
        p=random.splice(j,1)[0];
      }
      if(!p)break;
      tiles.push(p);
      w+=width(p,h);
    }
    if(tiles.length)bands.push({tiles,x:-w/2,h});
  }
  for(const [i,row] of ordered.entries()) {
    if(i)fillRow([...ordered[i-1].chain,...row.chain],
      [...ordered[i-1].tiles,...row.tiles,...(bands.at(-2)?.tiles||[])]);
    bands.push(row);
  }
  while(pool.length)fillRow([]);
  const origin=Math.min(...bands.map(r=>r.x));
  const elements=bands.map(({tiles,x,h})=>{
    const row=document.createElement('div');
    row.className='band';
    row.style.marginLeft=x-origin+'px';
    row.style.height=h+'px';
    for(const b of tiles) {
      const el=document.createElement('button');
      el.dataset.act='material:'+b.id;
      el.setAttribute('aria-label',b.title);
      el.className=b.kind==='channel'?'tile hub':'tile';
      el.style.width=width(b,h)+'px';
      el.innerHTML=b.kind==='channel'?`<span>${esc(b.title)}</span>`:preview(b);
      row.append(el);
    }
    return row;
  });
  return {elements,x:-origin,y:bands.slice(0,bands.indexOf(rows[0])).reduce((y,r)=>y+r.h,0)+side/2};
}

function showWall() {
  main.classList.add('exploring');
  const photos=state.blocks.filter(b=>b.type==='image');
  if(!photos.length) {main.innerHTML=empty('还没有图片');return}
  const owners=new Map(photos.map(b=>[b.id,[]]));
  for(const c of state.channels)for(const id of c.items)owners.get(id)?.push(c);
  const key=JSON.stringify(photos.map(p=>[p.id,...owners.get(p.id).map(c=>c.id)]));
  if(key!==wallKey) {
    wallKey=key;
    layout=buildWall(photos,owners);
  }
  main.replaceChildren();
  layout.then(({elements,x,y})=>{
    if(view.page!=='explore'||view.tab!==0||key!==wallKey)return;
    if(wall.firstChild!==elements[0])wall.replaceChildren(...elements);
    main.replaceChildren(wall);
    main.scrollTo(camera?.x??x-main.clientWidth/2,camera?.y??y-main.clientHeight/2);
  });
}
function rememberWall() {
  if(wall.isConnected)camera={x:main.scrollLeft,y:main.scrollTop};
  main.classList.remove('exploring');
}

// 触屏和触控板使用原生双向滚动；鼠标移过阈值才捕获拖动，避免松开时误点。
let drag;
wall.addEventListener('dragstart',e=>e.preventDefault());
wall.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse' && e.button===0) {
    drag={x:e.clientX,y:e.clientY,left:main.scrollLeft,top:main.scrollTop};
  }
});
wall.addEventListener('pointermove',e=>{
  if(!drag || e.pointerType!=='mouse')return;
  if(!(e.buttons&1)) {drag=null;return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!wall.hasPointerCapture(e.pointerId)) {
    if(Math.hypot(dx,dy)<5)return;
    wall.setPointerCapture(e.pointerId);
    wall.classList.add('dragging');
  }
  main.scrollTo(drag.left-dx,drag.top-dy);
});
function endDrag() {
  drag=null;
  wall.classList.remove('dragging');
}
wall.addEventListener('pointerup',endDrag);
wall.addEventListener('lostpointercapture',endDrag);

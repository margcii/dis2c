const $ = selector => document.querySelector(selector);
const main = $('main'), header = $('header'), footer = $('footer'), overlay = $('#overlay');
const esc = s => String(s ?? '').replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
  grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  bell:'<path d="M18.5 10a6.5 6.5 0 0 0-13 0c0 6-2.5 6-2.5 8h18c0-2-2.5-2-2.5-8M10 21a3 3 0 0 0 4 0M12 2v1.5"/>',
  chat:'<path d="M21.5 11.4c0 4.7-4.2 8.5-9.5 8.5-1.4 0-2.8-.2-4-.7l-5 1.5 1.4-4.3a8 8 0 0 1-1.9-5c0-4.7 4.2-8.5 9.5-8.5s9.5 3.8 9.5 8.5Z"/>',
  explore:'<circle cx="12" cy="12" r="9.5"/><path d="m16.5 7.5-3 6-6 3 3-6z" fill="currentColor"/>',
  following:'<path d="M5 3.5h14v17L12 16l-7 4.5z"/>',
  talks:'<path d="M17 10c0 3.6-3.3 6.5-7.5 6.5-1 0-2-.2-3-.5L2 17.4l1.3-4a6 6 0 0 1-1.2-3.5c0-3.6 3.4-6.5 7.5-6.5S17 6.4 17 10z"/><path d="M19.8 9.6c2 1.7 2.7 4.8.8 7.5l1 3.5-3.9-1.2c-2.3.8-5 .5-6.7-.8"/>',
  plus:'<path d="M12 4v16M4 12h16"/>', back:'<path d="m14.5 5-7 7 7 7"/>',
  next:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m4 12 5 5L20 6"/>', link:'<path d="m10 13 4-4m-4 0 3-3a4.25 4.25 0 0 1 6 6l-3 3m-2 0-3 3a4.25 4.25 0 0 1-6-6l3-3"/>',
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6"/>',
  paper:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
  play:'<path d="M6 3.5v17L20 12Z" stroke="none" fill="currentColor"/>',
  quote:'<path d="M4 12h5v6H3v-6q0-5 5-6m7 6h5v6h-6v-6q0-5 5-6"/>',
  folder:'<path d="M3 5h7l2 2h9v12H3z"/>', down:'<path d="m6 9 6 6 6-6"/>',
  sort:'<path d="M4 7h16M4 17h16"/><g fill="var(--surface)"><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/></g>'
};
const icon = (name,size=21) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const btn = (action,content,cls='',label='') => `<button type="button" data-act="${action}" class="${cls}" ${label?`aria-label="${esc(label)}"`:''}>${content}</button>`;
const ib = (a,i,label,size) => btn(a,icon(i,size),'icon',label);
const asset = path => window.dis2cAssets?.[path] ?? path;
const avatar = n => `<img class="avatar" src="${asset(`assets/face${n}.jpg`)}" alt="">`;
const empty = text => `<div class="empty">${text}</div>`;
const time = stamp => {
  const n = Math.floor((Date.now()-stamp)/minute);
  return n<1?'刚刚':n<60?`${n} 分钟前`:n<1440?`${Math.floor(n/60)} 小时前`:`${Math.floor(n/1440)} 天前`;
};
let db, state, timer;
let view={page:'about',tab:0}, stack=[], quotes=new Set();
let exploreTab=0, articleScroll=0;
const item = id => state.blocks.find(b=>b.id===id) || state.channels.find(c=>c.id===id);
const thread = id => state.discussions.find(t=>t.id===id);
const mine = () => state.channels.filter(c=>!c.author);
const library = () => state.blocks.filter(b=>!b.author || mine().some(c=>c.items.includes(b.id)));
const activity = t => t.replies.at(-1)?.time || t.time;
const recent = () => [...state.discussions].sort((a,b)=>activity(b)-activity(a));
const related = id => recent().filter(t=>t.source===id || t.refs.includes(id) || t.replies.some(r=>r.refs.includes(id)));
const urls = new WeakMap();
function media(b) {
  if (!b.file) return asset(b.src || b.image);
  if (!urls.has(b.file)) urls.set(b.file,URL.createObjectURL(b.file));
  return urls.get(b.file);
}
function toast(msg) {
  clearTimeout(timer);
  $('#toast').textContent=msg;
  timer=setTimeout(()=>$('#toast').textContent='',2800);
}
// 原型数据和本地文件作为同一个快照保存，刷新后仍能打开附件。
function save() {
  if (!db) return toast('当前浏览器仅保留本次预览的更改');
  const tx=db.transaction('demo','readwrite');
  tx.objectStore('demo').put(state,'v1');
  tx.onabort=()=>toast('浏览器空间不足，改动未保存');
}
async function start() {
  try {
    state=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('dis2c',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('demo');
      req.onerror=reject;
      req.onsuccess=()=>{
        db=req.result;
        const read=db.transaction('demo').objectStore('demo').get('v1');
        read.onsuccess=()=>resolve(read.result);
        read.onerror=reject;
      };
    });
  } catch { db=null }
  if (!state) state=sampleData();
  if (!state.wallSamples) { addWallSamples(state); save() }
  if (!state.articleSamples) { addArticleSamples(state); save() }
  render();
}
function go(page,id,tab=0) {
  stack.push({...view,scroll:main.scrollTop,quotes:[...quotes]});
  view={page,id,tab};
  quotes.clear();
  render();
}
function back() {
  view=stack.pop()||{page:'explore',tab:0};
  quotes=new Set(view.quotes || []);
  render(view.scroll);
}
function root(page) {
  stack=[];
  view={page,tab:page==='explore'?exploreTab:0};
  quotes.clear();
  render();
}
function titleBar(title,actions='',leading='') {
  return `<div class="bar">${leading||ib('back','back','返回',24)}<h2>${esc(title)}</h2><div class="actions">${actions}</div></div>`;
}
const types=['Blocks','Channels','Discussions'];
function tabs(labels=types,extra='') {
  return `<div class="tabs">${labels.map((s,i)=>btn('tab:'+i,s,i===view.tab?'active':'')).join('')}${extra}</div>`;
}
function nav() {
  const link = (page,i,name) => btn('root:'+page,(i?icon(i,23):avatar(0))+`<span>${name}</span>`,view.page===page?'active':'');
  return `<nav>${link('explore','explore','发现')}${link('following','following','关注')}${btn('add',icon('plus',25),'add','新建')}${link('talks','talks','讨论')}${link('profile',null,'我的')}</nav>`;
}
function preview(b) {
  if(b.kind==='channel') return `<span class="mosaic">${b.items.slice(0,4).map(id=>`<span>${preview(item(id))}</span>`).join('')||icon('folder',26)}</span>`;
  if(b.type==='text') return `<span class="paper"><b>“</b><span>${esc(b.text)}</span>${b.credit?`<small>— ${esc(b.credit)}</small>`:''}</span>`;
  if(b.image || b.type==='image') return `<img src="${esc(asset(b.image)||media(b))}" alt="">${b.type==='audio'?`<span class="play">${icon('play',13)} 0:48</span>`:''}`;
  return `<span class="file">${icon(b.type==='link'?'link':b.type==='video'?'play':'paper',30)}<small>${esc(b.file?.name||b.src)}</small></span>`;
}
function thumb(b) { return `<span class="thumb">${preview(b)}</span>` }
function materialCard(b) {
  const cover=`<span class="cover">${preview(b)}</span>`;
  if(b.kind==='block') {
    return `<article class="card">${btn('material:'+b.id,cover,'cardMain',b.title)}</article>`;
  }
  const count=related(b.id).length;
  const meta=b.kind==='channel'?`<small>${b.items.length} 个收录 · ${people[b.author]}</small>`:'';
  return `<article class="card">
    ${btn('material:'+b.id,`${cover}<span class="caption">${esc(b.title)}</span>${meta}`,'cardMain',b.title)}
    ${btn('related:'+b.id,`${icon('chat',15)} ${count||''}`,'count',`${b.title} 的讨论 ${count}`)}
  </article>`;
}
function grid(data) {
  return data.length?`<div class="grid">${data.map(materialCard).join('')}</div>`:empty('这里还没有内容');
}
function by(n,stamp) {
  return `<div class="by">${avatar(n)}<b>${people[n]}</b>${stamp?`<span>·</span>${time(stamp)}`:''}</div>`;
}
function ref(id) {
  const b=item(id);
  return btn('material:'+id,`${thumb(b)}<span class="grow"><b>${esc(b.title)}</b><small>${b.kind==='channel'?'Channel':'Block'} · ${people[b.author]}</small></span>${icon('next',16)}`,'ref');
}
function threadList(data) {
  return data.length?data.map(t=>btn('thread:'+t.id,`
    ${by(t.author,t.time)}
    <div class="summary"><div class="grow"><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></div>${thumb(item(t.source))}</div>
    <div class="meta">${icon('chat',15)} ${t.replies.length} 条回复 <span>·</span> ${time(activity(t))}更新${state.following.includes(t.id)?'<em>已关注</em>':''}</div>`,'threadRow',t.title)).join(''):empty('还没有讨论');
}
function about() {
  header.innerHTML=`<div class="bar brand"><h1><img src="${asset('assets/mark.svg')}" alt="">dis2c</h1><span class="about-label">ABOUT</span></div>`;
  main.innerHTML=`<div class="about">
    <h1>Discussion to Connection</h1>
    <p>dis2c 沿用 <a href="https://www.are.na/" target="_blank" rel="noopener noreferrer">Are.na</a> 的逻辑和信息结构：每份材料是一个 Block，可通过 Connect 收进多个集合（Channel）。</p>
    <section class="about-talk">
      <h2>${icon('talks',21)} Discussion · 讨论成为关联</h2>
      <p>从 Block 或 Channel 直接发起讨论。回复时用 @ 带入另一份材料，后来的人就能从两份材料找到同一场对话。</p>
      ${btn('thread:warm',`<img src="${asset('assets/arch.webp')}" alt=""><span>${icon('chat',16)}如何拍出建筑的温度？</span><img src="${asset('assets/building.webp')}" alt="">`,'example','查看示例讨论')}
      <small>原型中，蓝色标记与讨论有关的功能。</small>
    </section>
    <section>
      <h2>${icon('grid',20)} 图墙 · 沿着共同收录探索</h2>
      <p>Channel 是节点，共同收录的图片是连接。上下左右拖动，沿着一张图走进另一个集合。</p>
      <div class="about-wall"><span>城市的褶皱</span><img src="${asset('assets/arch.webp')}" alt="红砖之间"><span>形式与秩序</span></div>
    </section>
    <section>
      <h2>${icon('down',20)} 长按滑选 · 快速收录</h2>
      <p>轻点 Block 或 Channel 看详情。长按聚焦，左侧显示信息。按住下滑到「加入 Channel」，松开后选择集合。</p>
    </section>
  </div>`;
  footer.innerHTML=`<div class="enter">${btn('enter','进入图墙'+icon('next',17),'primary wide')}</div>`;
}
function explore() {
  const dot=state.notices.some(n=>n.unread)?'unread':'';
  header.innerHTML=`<div class="bar brand"><h1><img src="${asset('assets/mark.svg')}" alt="">dis2c</h1>
    <div class="actions">${btn('about','About','quiet')}${ib('search','search','搜索',23)}${btn('notices',icon('bell',23),'icon '+dot,'通知')}</div></div>`+tabs(['图墙','文章']);
  exploreTab=view.tab;
  if(!view.tab) return showWall();
  main.classList.add('article-feed');
  const articles=state.blocks.filter(b=>b.type==='text'||b.type==='link');
  main.innerHTML=articles.length?articles.map(b=>`
    <article class="article-row">
      ${btn('material:'+b.id,`<span class="article-kind">${b.type==='link'?'链接文章':'文字 · 阅读'}</span>
        <h2>${esc(b.title)}</h2>${by(b.author)}
        <p>${esc(b.summary||b.text||'打开阅读这篇链接文章')}</p>`,'article-open')}
      <div class="article-actions">${btn('connect:'+b.id,icon('plus',16)+'Connect')}
      ${btn('related:'+b.id,icon('chat',16)+`讨论 ${related(b.id).length||''}`)}</div>
    </article>`).join(''):empty('还没有文章');
  main.scrollTop=articleScroll;
}
function material(b) {
  const isChannel=b.kind==='channel';
  if(!isChannel && (b.type==='text'||b.type==='link')) return articleReader(b);
  header.innerHTML=titleBar(isChannel?'Channel':'Block');
  const src=esc(media(b));
  let content='';
  if(!isChannel) {
    if(b.type==='video') content=`<video src="${src}" controls playsinline></video>`;
    else if(b.type==='audio') content=`${b.image?`<img src="${esc(asset(b.image))}" alt="">`:''}<audio src="${src}" controls></audio>`;
    else if(b.type==='file') content=`<a href="${src}" download="${esc(b.file.name)}">下载 ${esc(b.file.name)}</a>`;
    else content=preview(b);
  }
  const discussions=related(b.id);
  const parents=state.channels.filter(c=>c.items.includes(b.id));
  main.innerHTML=`<section class="detail">
    ${content?`<div class="hero">${content}</div>`:''}
    <h1>${esc(b.title)}</h1>${by(b.author)}
    ${b.text?`<p>${esc(b.text)}</p>`:''}
    <div class="pair">${btn('connect:'+b.id,icon('plus',18)+'Connect','secondary')}${btn('discuss:'+b.id,icon('chat',18)+'发起讨论','primary')}</div>
  </section>
  <section id="related"><h4>相关讨论 <i>${discussions.length}</i></h4>${discussions.length?threadList(discussions):btn('discuss:'+b.id,'发起第一场讨论','empty wide')}</section>
  ${isChannel?`<h4>收录内容 <i>${b.items.length}</i></h4>${grid(b.items.map(item))}`:''}
  ${parents.length?`<h4>收录于 <i>${parents.length}</i></h4><section class="pad">${parents.map(c=>ref(c.id)).join('')}</section>`:''}`;
}
function articleReader(b) {
  header.innerHTML=titleBar('文章');
  const discussions=related(b.id);
  const parents=state.channels.filter(c=>c.items.includes(b.id));
  let source='';
  if(b.type==='link') {
    try {
      const url=new URL(b.src);
      if(['https:','http:'].includes(url.protocol)) source=`<a class="article-source" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">阅读原文 ↗ <small>${esc(url.hostname)}</small></a>`;
    } catch {}
  }
  main.innerHTML=`<article class="article-reader">
    <span class="article-kind">${b.type==='link'?'链接文章':'文字 Block'} · ${Math.max(1,Math.ceil((b.text||'').length/350))} 分钟阅读</span>
    <h1>${esc(b.title)}</h1>${by(b.author)}
    ${b.summary?`<p class="article-lead">${esc(b.summary)}</p>`:''}
    <div class="article-body">${(b.text||'这是一篇站外文章，点击下方链接继续阅读。').split(/\n\s*\n/).map(p=>`<p>${esc(p)}</p>`).join('')}</div>
    ${b.credit?`<p class="article-credit">— ${esc(b.credit)}</p>`:''}${source}
    <div class="pair">${btn('connect:'+b.id,icon('plus',18)+'Connect','secondary')}${btn('discuss:'+b.id,icon('chat',18)+'发起讨论','primary')}</div>
  </article>
  <section id="related"><h4>相关讨论 <i>${discussions.length}</i></h4>${discussions.length?threadList(discussions):btn('discuss:'+b.id,'发起第一场讨论','empty wide')}</section>
  ${parents.length?`<h4>收录于 <i>${parents.length}</i></h4><section class="pad">${parents.map(c=>ref(c.id)).join('')}</section>`:''}`;
}
function followButton(t) {
  const on=state.following.includes(t.id);
  return btn('follow:'+t.id,icon(on?'check':'plus',16)+(on?'已关注':'关注'),on?'secondary tiny':'primary tiny');
}
function citation(t,id,editing=false) {
  const r=t.replies.find(r=>r.id===id);
  const copy=`<b>${people[r.author]}</b> ${esc(r.text||item(r.refs[0])?.title||'引用回复')}`;
  return btn((editing?'unquote:':'jump:')+id,`<span>${copy}</span>${editing?icon('close',16):''}`,'citation',editing?'移除引用 '+people[r.author]:'查看引用 '+people[r.author]);
}
function discussion(t) {
  header.innerHTML=titleBar('Discussion',followButton(t));
  main.innerHTML=`<section class="post">
    <h1>${esc(t.title)}</h1>${by(t.author,t.time)}${ref(t.source)}
    <p>${esc(t.text)}</p>${t.refs.map(ref).join('')}
    </section><h4>回复 <i>${t.replies.length}</i></h4>
    ${t.replies.map((r,i)=>`<article class="reply" id="r-${r.id}">
      <div class="row">${by(r.author,r.time)}${btn('quote:'+r.id,'','quote','引用第 '+(i+1)+' 条回复')}</div>
      ${r.quotes.map(id=>citation(t,id)).join('')}
      ${r.text?`<p>${esc(r.text)}</p>`:''}${r.refs.map(ref).join('')}
    </article>`).join('')||empty('还没有回复，来聊聊吧')}`;
  quoteBar();
}
function quoteBar() {
  document.querySelectorAll('.quote').forEach(el=>{
    const on=quotes.has(el.dataset.act.split(':')[1]);
    el.classList.toggle('selected',on);
    el.setAttribute('aria-pressed',on);
    el.innerHTML=on?icon('check',14)+'已引用':icon('quote',14)+'引用';
  });
  footer.innerHTML=`<div class="response">
    ${quotes.size?ib('clear','close','清除引用'):avatar(0)}
    ${btn('respond',quotes.size?`回复 · ${quotes.size} 条引用`:'写下回复…','write')}
    ${btn('respond:at','@','icon at','提及材料')}
    ${ib('respond:file','upload','上传材料',20)}</div>`;
}
function jump(id) {
  const el=document.getElementById('r-'+id);
  if (!el) return;
  el.scrollIntoView({block:'center'});
  el.animate([{backgroundColor:'var(--blue-wash)'},{backgroundColor:'transparent'}],1300);
}
function notifications() {
  header.innerHTML=titleBar('通知',btn('readAll','全部已读','quiet'));
  main.innerHTML=state.notices.map(n=>{
    const t=thread(n.thread),r=t.replies.find(r=>r.id===n.reply);
    return btn('notice:'+n.id,`${by(r.author,r.time)}<h3>${esc(t.title)}</h3><p>${esc(r.text||'添加了新材料')}</p>`,'notice '+(n.unread?'new':''));
  }).join('')||empty('暂无更新');
}
// 本地演示：新关注后模拟其他读者的一次回复，更新与真实回复共用同一个讨论。
const pending=new Map();
function follow(id) {
  const t=thread(id);
  if (state.following.includes(id)) {
    state.following=state.following.filter(x=>x!==id);
    clearTimeout(pending.get(id));
    pending.delete(id);
    toast('已取消关注');
  } else {
    state.following.unshift(id);
    toast(t.demoSent?'已关注':'已关注，稍后会收到一条模拟回复');
    if(!t.demoSent) pending.set(id,setTimeout(()=>{
      pending.delete(id);
      t.demoSent=true;
      const r={id:uid(),author:t.author===3?1:3,time:Date.now(),refs:[],quotes:[],
        text:`我把「${item(t.source).title}」也收进了自己的收藏。想听听你最初是怎么发现它的？`};
      t.replies.push(r);
      state.notices.unshift({id:uid(),thread:id,reply:r.id,unread:true});
      save();
      if(view.page!=='search') render(main.scrollTop);
      toast(`${people[r.author]} 回复了「${t.title}」`);
    },12000));
  }
  save();
  header.innerHTML=titleBar('Discussion',followButton(t));
}
function render(scroll=0) {
  cancelQuickConnect();
  const titles={about:'About',explore:'发现',following:'关注',profile:'我的主页',talks:'讨论',thread:'讨论',notices:'通知',material:item(view.id)?.title,search:'搜索'};
  $('#phone').dataset.page=view.page;
  if(main.classList.contains('exploring')) rememberWall();
  if(main.classList.contains('article-feed')) articleScroll=main.scrollTop;
  main.classList.remove('article-feed');
  document.title=`dis2c · ${titles[view.page]}`;
  footer.innerHTML=stack.length?'':nav();
  const t=view.tab;
  if(view.page==='about')about();
  if (view.page==='explore') return explore();
  if (view.page==='material') material(item(view.id));
  if (view.page==='thread') discussion(thread(view.id));
  if (view.page==='notices') notifications();
  if (view.page==='search') searchView();
  if (view.page==='profile') {
    header.innerHTML=`<div class="profile">${avatar(0)}<div><h2>${people[0]}</h2><small>@zao · 收藏日常里的形状和声音</small></div></div>`+tabs();
    main.innerHTML=t===2?threadList(recent().filter(d=>!d.author)):grid(t?mine():library());
  }
  if (view.page==='following'||view.page==='talks') {
    const followed=view.page==='following';
    header.innerHTML=`<h1 class="heading">${titles[view.page]}</h1>`+
      (followed?'':tabs(['全部','我参与的','我发起的'],ib('sort','sort','讨论排序',19)));
    let data=view.byTime?state.discussions:recent();
    if(followed) data=data.filter(d=>state.following.includes(d.id));
    else if(t===1) data=data.filter(d=>d.replies.some(r=>!r.author));
    else if(t===2) data=data.filter(d=>!d.author);
    main.innerHTML=data.length?threadList(data):empty('这里还没有讨论')+btn('root:talks','浏览所有讨论','secondary centered');
  }
  main.scrollTop=scroll||0;
}
function searchView() {
  header.innerHTML=`<div class="bar">${ib('back','back','返回')}<input type="search" placeholder="搜索材料、集合和讨论" value="${esc(view.q)}"></div>`;
  const input=header.querySelector('input');
  input.oninput=()=>{
    view.q=input.value;
    const q=view.q.trim().toLowerCase();
    const match=b=>[b.title,b.text,...(b.replies||[]).map(r=>r.text)].join(' ').toLowerCase().includes(q);
    const materials=[...state.blocks,...state.channels].filter(match);
    const topics=q?recent().filter(match):[];
    main.innerHTML=materials.length+topics.length?`${topics.length?`<h4 class="discussion-label">Discussions</h4>${threadList(topics)}`:''}
      ${materials.length?`<h4>Blocks / Channels</h4><div class="pad">${materials.map(b=>ref(b.id)).join('')}</div>`:''}`:empty('没有找到匹配的内容');
  };
  input.oninput();
  if(!view.q) input.focus();
}
const actions={
  root,back,
  about:()=>go('about'),
  enter:()=>{exploreTab=0;root('explore')},
  follow,jump,
  quote:id=>{if(quotes.has(id)) quotes.delete(id); else quotes.add(id);quoteBar()},
  clear:()=>{quotes.clear();quoteBar()},
  notice:id=>{
    const n=state.notices.find(n=>n.id===id);
    n.unread=false;save();go('thread',n.thread);jump(n.reply);
  },
  readAll:()=>{state.notices.forEach(n=>n.unread=false);save();notifications()},
  tab:i=>{view.tab=Number(i);render()},
  material:id=>go('material',id),
  related:id=>{go('material',id);main.scrollTop=$('#related').offsetTop},
  thread:id=>go('thread',id),
  notices:()=>go('notices'),
  search:()=>go('search')
};
document.addEventListener('click',e=>{
  const control=e.target.closest('[data-act]');
  if(!control) return;
  const [name,...args]=control.dataset.act.split(':');
  actions[name](...args);
});
window.addEventListener('DOMContentLoaded',start);

// 发布与回复共用同一个编辑器。
let draft, upload, leaveSheet, mentionPos;
function sheet(title,html,cancel=hide,cta='') {
  leaveSheet=cancel;
  overlay.classList.toggle('compose',!!draft);
  overlay.hidden=false;
  header.inert=main.inert=footer.inert=true;
  overlay.innerHTML=`<section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="bar">${ib('dismiss',cancel===hide?'close':'back','关闭',22)}<h2>${esc(title)}</h2>${cta}</div>
    <div class="pad">${html}</div></section>`;
}
function hide() {
  overlay.hidden=true;
  overlay.innerHTML='';
  header.inert=main.inert=footer.inert=false;
  draft=upload=null;
}
overlay.addEventListener('click',e=>{if(e.target===overlay) leaveSheet()});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!overlay.hidden)leaveSheet();
  else if(stack.length)back();
});
function removeButton(action,label) {return ib(action,'close',label,17)}
function attached(b,action) {
  return `<div class="attached">${thumb(b)}<div class="grow"><b>${esc(b.title)}</b>
    <small>${b.file && !item(b.id)?destination(b):b.kind==='channel'?'Channel':'Block'}</small></div>${action?removeButton(action,'移除 '+b.title):''}</div>`;
}
function compose() {
  const source=draft.source;
  const cited=[...quotes].map(id=>citation(thread(view.id),id,true)).join('');
  sheet(source?'发起讨论':'写回复',`
    ${source?attached(item(source))+`<input id="subject" placeholder="讨论标题" maxlength="96" value="${esc(draft.title)}">`:''}
    ${cited?`<small>${quotes.size} 条引用</small>${cited}`:''}
    <textarea id="message" rows="4" placeholder="写下你的想法，输入 @ 引用材料">${esc(draft.text)}</textarea>
    ${draft.refs.map(id=>attached(item(id),'removeRef:'+id)).join('')}
    ${draft.files.map(b=>attached(b,'removeFile:'+b.id)).join('')}
    <div class="tools">${btn('mention','<strong>@</strong> 我的材料')}${btn('choose',icon('upload',18)+'上传')}</div>
    `,hide,btn('send',source?'发布':'发送','primary tiny'));
  const input=$('#message');
  input.oninput=()=>{
    draft.text=input.value;
    const pos=input.selectionStart;
    if(['@','＠'].includes(input.value[pos-1])) {
      draft.text=input.value.slice(0,pos-1)+input.value.slice(pos);
      mentionPos=pos-1;
      mention();
    }
  };
  if(source) $('#subject').oninput=e=>draft.title=e.target.value;
}
function mention(tab=0) {
  sheet('我的材料',`<input type="search" id="find" placeholder="在个人主页中搜索">
    <div class="tabs">${['Blocks','Channels'].map((v,i)=>btn('picktype:'+i,v,i===tab?'active':'')).join('')}</div>
    <div id="options"></div>`,compose);
  const input=$('#find');
  input.oninput=()=>{
    const q=input.value.trim().toLowerCase();
    const data=(tab?mine():library()).filter(b=>b.title.toLowerCase().includes(q));
    $('#options').innerHTML=data.map(b=>btn('pick:'+b.id,`${thumb(b)}<span class="grow">${esc(b.title)}</span>${icon(draft.refs.includes(b.id)?'check':'plus',18)}`,'option',b.title)).join('')||empty('没有找到材料');
  };
  input.oninput();
}
function choose() {
  $('#file').value='';
  $('#file').click();
}
$('#file').onchange=e=>{
  const file=e.target.files[0];
  if(!file)return;
  const type=file.type.split('/')[0];
  upload={id:uid(),kind:'block',title:file.name.replace(/\.[^.]+$/,'')||file.name,author:0,
    type:['image','video','audio'].includes(type)?type:'file',file};
  showUpload();
};
function destination(b) {
  return b.channel?'同时收录到 '+esc(item(b.channel).title):'仅发布到个人主页';
}
function showUpload() {
  const b=upload;
  const src=esc(media(b));
  const previewHtml=b.type==='audio'?`<audio controls src="${src}"></audio>`:b.type==='video'?`<video controls playsinline src="${src}"></video>`:preview(b);
  sheet('上传 Block',`<div class="hero upload">${previewHtml}</div>
    <label>标题<input id="filename" value="${esc(b.title)}" maxlength="100"></label>
    ${btn('destination',`${icon('folder')}<span class="grow">选择 Channel<small>${destination(b)}</small></span>${icon('next',17)}`,'option','选择 Channel')}
    ${draft?'<p class="hint">发送时同步发布为你的 Block。</p>':''}
    ${btn('acceptFile',draft?(draft.source?'加入主帖':'加入回复'):'发布 Block','primary wide')}`,draft?compose:hide);
  $('#filename').oninput=e=>b.title=e.target.value;
}
function destinationSheet() {
  sheet('收录到 Channel',[
    {title:'仅发布到个人主页',id:''},...mine()
  ].map(b=>btn('target:'+b.id,`${icon(b.id?'folder':'paper')}<span class="grow">${esc(b.title)}</span>${(upload.channel||'')===b.id?icon('check'):''}`,'option',b.title)).join('')+btn('newChannel:upload',icon('plus',18)+'新建 Channel','option'),showUpload);
}
function publish(b) {
  if(b.channel) item(b.channel).items.unshift(b.id);
  delete b.channel;
  state.blocks.unshift(b);
}
function acceptFile() {
  upload.title=upload.title.trim();
  if(!upload.title)return toast('请填写标题');
  if(draft) {
    draft.files.push(upload);
    upload=null;
    compose();
  } else {
    const id=upload.id;
    publish(upload);
    save();hide();go('material',id);toast('已发布到个人主页');
  }
}
function send() {
  const {source,title,text,refs,files}=draft;
  if(source&&!title.trim())return toast('请填写讨论标题');
  if(!source&&!text.trim()&&!refs.length&&!files.length)return toast('写点内容，或带入一份材料');
  files.forEach(publish);
  const post={id:uid(),author:0,text:text.trim(),refs:[...refs,...files.map(b=>b.id)],time:Date.now()};
  if(source) {
    state.discussions.unshift({...post,source,title:title.trim(),replies:[]});
    hide();go('thread',post.id);
  } else {
    thread(view.id).replies.push({...post,quotes:[...quotes]});
    quotes.clear();
    hide();render();jump(post.id);
  }
  save();
  if(files.length)toast(`已同步发布 ${files.length} 个 Block`);
}
function add() {
  sheet('新建',[
    ['choose','upload','上传文件'],['note:text','paper','文字 Block'],
    ['note:link','link','链接 Block'],['newChannel','folder','新建 Channel']
  ].map(([a,i,name])=>btn(a,icon(i)+name,'option')).join(''));
}
function note(type) {
  const link=type==='link';
  sheet(link?'链接 Block':'文字 Block',`
    <input id="name" maxlength="100" placeholder="标题（可选）">
    ${link?'<input id="url" type="url" placeholder="https://…">':''}
    <textarea id="body" rows="5" placeholder="${link?'写下介绍（可选）':'写下一段文字…'}"></textarea>`,add,btn('postNote:'+type,'发布','primary tiny'));
}
function postNote(type) {
  const b={id:uid(),title:$('#name').value.trim(),kind:'block',author:0,text:$('#body').value.trim(),type};
  if(type==='link') {
    let url;
    try { url=new URL($('#url').value.trim()) } catch {}
    if(!url || !['https:','http:'].includes(url.protocol)) return toast('请输入 http 或 https 链接');
    b.src=url.href;
    b.title||=url.hostname;
  } else {
    if(!b.text)return toast('请先填写内容');
    b.title||=b.text.slice(0,24);
  }
  publish(b);save();hide();go('material',b.id);
}
// Channel 可以嵌套，但不能把自己或自己的上级放进来。
function containsChannel(b,id) {
  return b.id===id || (b.kind==='channel' && b.items.some(child=>containsChannel(item(child),id)));
}
function connect(id) {
  const b=item(id);
  const options=mine().filter(c=>!containsChannel(b,c.id));
  sheet('Connect 到…',attached(b)+options.map(c=>{
    const added=c.items.includes(id);
    return btn(`collect:${id}:${c.id}`,`${thumb(c)}<span class="grow">${esc(c.title)}</span>${added?'已收录'+icon('check',16):icon('plus',18)}`,'option',c.title);
  }).join('')+btn('newChannel:'+id,icon('plus',18)+'新建 Channel','option'));
}
function collect(id,channelId) {
  const c=item(channelId);
  if(c.items.includes(id)) return toast('已收录在这个 Channel');
  c.items.unshift(id);
  save();hide();render(main.scrollTop);toast('已收录到 '+c.title);
}
function newChannel(from='') {
  const cancel=from==='upload'?destinationSheet:from?()=>connect(from):add;
  sheet('新建 Channel',`<input id="name" maxlength="64" placeholder="Channel 名称">
    <textarea id="description" placeholder="简介（可选）" rows="3"></textarea>
    ${btn('createChannel:'+from,from==='upload'?'创建并选择':from?'创建并收录':'创建','primary wide')}`,cancel);
  $('#name').focus();
}
function createChannel(from) {
  const title=$('#name').value.trim();
  if(!title)return toast('请填写名称');
  const c={id:uid(),author:0,title,text:$('#description').value.trim(),items:[],kind:'channel'};
  state.channels.unshift(c);
  if(from==='upload') {
    upload.channel=c.id;save();showUpload();
  } else if(from) collect(from,c.id);
  else { save();hide();go('material',c.id) }
}
Object.assign(actions,{
  add,note,postNote,connect,collect,newChannel,createChannel,
  sort:()=>sheet('讨论排序',['最近更新','最新发布'].map((s,i)=>btn('order:'+i,s+(!!i===!!view.byTime?icon('check',17):''),'option')).join('')),
  order:i=>{view.byTime=!!Number(i);hide();render()},
  dismiss:()=>leaveSheet(),choose,send,acceptFile,destination:destinationSheet,
  respond:mode=>{
    draft={text:'',refs:[],files:[]};
    compose();
    if(mode==='at') mention();
    else if(mode==='file') choose();
    else $('#message').focus();
  },
  discuss:source=>{
    draft={source,title:'',text:'',refs:[],files:[]};
    compose();$('#subject').focus();
  },
  mention:()=>{mentionPos=$('#message').selectionStart;mention()},
  picktype:i=>mention(+i),
  pick:id=>{
    if(!draft.refs.includes(id)) draft.refs.push(id);
    compose();
    const pos=mentionPos??draft.text.length;
    $('#message').focus();
    $('#message').setSelectionRange(pos,pos);
    mentionPos=null;
  },
  removeRef:id=>{draft.refs=draft.refs.filter(x=>x!==id);compose()},
  removeFile:id=>{draft.files=draft.files.filter(b=>b.id!==id);compose()},
  unquote:id=>{quotes.delete(id);quoteBar();compose()},
  target:id=>{upload.channel=id;showUpload()}
});

// 所有材料入口共用长按手势；选择集合与详情页的 Connect 共用同一套逻辑。
const quick=document.createElement('div');
quick.className='quick';
quick.hidden=true;
$('#phone').append(quick);
let press, blockClick=false;

function cancelQuickConnect() {
  clearTimeout(press?.timer);
  press=null;
  quick.hidden=true;
  quick.replaceChildren();
}

function showQuickConnect() {
  const {target,x,y,pointer}=press;
  if(!target.isConnected||!overlay.hidden)return cancelQuickConnect();
  const b=item(target.dataset.act.split(':')[1]);
  const channel=b.kind==='channel';
  const count=channel?`${b.items.length} 个收录`:
    `${state.channels.filter(c=>c.items.includes(b.id)).length} 个 Channel`;
  const isTile=target.classList.contains('tile');
  const rect=target.getBoundingClientRect();
  const screen=$('#phone').getBoundingClientRect();
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  // 靠近边缘时只移动浮层中的预览，为左侧信息和下方触控区留出空间。
  const w=isTile?rect.width:140, h=isTile?rect.height:140;
  const scale=Math.min(1,(screen.width-150)/w,(screen.height-100)/h);
  const width=w*scale,height=h*scale;
  const left=clamp(rect.left-screen.left+(rect.width-width)/2,138,screen.width-width-12);
  const top=clamp(rect.top-screen.top+(rect.height-height)/2,16,screen.height-height-86);
  const buttonWidth=Math.max(154,width);
  const buttonX=clamp(x-screen.left-buttonWidth/2,8,screen.width-buttonWidth-8);
  quick.innerHTML=`
    <div class="quick-info">
      <small>${channel?'Channel':'Block'}</small>
      <strong>${esc(b.title)}</strong>
      ${by(b.author)}<small>${count}</small>
      <small class="discussion-label">${related(b.id).length} 场讨论</small>
    </div>
    <div class="quick-preview ${channel?'hub':''}" aria-hidden="true">
      ${channel?`<span>${esc(b.title)}</span>`:preview(b)}
    </div>
    ${btn('connect:'+b.id,icon('plus',18)+'加入 Channel','quick-add')}`;
  const [info,previewEl,action]=quick.children;
  Object.assign(previewEl.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  Object.assign(action.style,{left:buttonX+'px',top:(top+height+14)+'px',width:buttonWidth+'px'});
  quick.hidden=false;
  info.style.right=(screen.width-left+8)+'px';
  info.style.top=clamp(top+(height-info.offsetHeight)/2,10,screen.height-info.offsetHeight-80)+'px';
  press.action=action;
  press.id=b.id;
  blockClick=true;
  target.setPointerCapture(pointer);
}

function overAction(e) {
  const r=press.action.getBoundingClientRect();
  return e.clientX>=r.left-6 && e.clientX<=r.right+6 &&
    e.clientY>=r.top-6 && e.clientY<=r.bottom+6 && e.clientY>press.y+8;
}

document.addEventListener('pointerdown',e=>{
  blockClick=false;
  if(!e.isPrimary)return cancelQuickConnect();
  if(!quick.hidden)return;
  const target=e.target.closest('main [data-act^="material:"]');
  if(!target||e.button!==0)return;
  press={target,x:e.clientX,y:e.clientY,pointer:e.pointerId,timer:setTimeout(showQuickConnect,420)};
},true);

document.addEventListener('pointermove',e=>{
  if(e.pointerId!==press?.pointer)return;
  const moved=Math.hypot(e.clientX-press.x,e.clientY-press.y)>8;
  if(!press.action) {
    if(moved)cancelQuickConnect();
    return;
  }
  e.stopPropagation();
  press.moved ||= moved;
  press.action.classList.toggle('armed',overAction(e));
},true);

document.addEventListener('pointerup',e=>{
  if(e.pointerId!==press?.pointer)return;
  clearTimeout(press.timer);
  if(!press.action) {press=null;return}
  const {id,moved}=press;
  if(overAction(e)) {
    cancelQuickConnect();
    connect(id);
  } else if(moved)cancelQuickConnect();
  else press=null; // 原地松手也可以再点一次按钮。
},true);

// 浏览器在长按松手后可能再补发 click，不能让它打开详情或点穿选择浮窗。
document.addEventListener('click',e=>{
  if(blockClick && e.detail) {
    e.preventDefault();
    e.stopImmediatePropagation();
    blockClick=false;
  }
},true);
quick.addEventListener('click',e=>{
  const add=e.target.closest('.quick-add');
  cancelQuickConnect();
  if(add)connect(add.dataset.act.split(':')[1]);
  e.stopPropagation();
});
main.addEventListener('touchmove',e=>{
  if(press?.action && e.cancelable)e.preventDefault();
},{passive:false});
main.addEventListener('contextmenu',e=>{
  if(press||!quick.hidden)e.preventDefault();
});
document.addEventListener('pointercancel',cancelQuickConnect);
window.addEventListener('blur',cancelQuickConnect);
window.addEventListener('resize',cancelQuickConnect);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!quick.hidden) {
    e.stopImmediatePropagation();
    cancelQuickConnect();
  }
},true);

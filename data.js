// 示例里的用户、帖子和归属关系均为虚构。0 为当前用户。
const people = ['林早', 'Aya', '徐川', '阿鹭', 'Nori', '周末电台'];
const minute = 60000;
const uid = () => crypto.getRandomValues(new Uint32Array(3)).join('-');
// 增量补充内容墙的示例，老版本的本地收藏和帖子仍指向原来的材料。
function addWallSamples(data) {
  const photos = [
    ['towers','仰角',2],['window','午后三点',3],['valley','山谷里的风',5],
    ['road','一条路的尽头',3],['marble','石材与木',4],['stars','星野',2],
    ['brush','原色',1],['neon','走廊',1],['score','手写谱',5],
    ['still','瓶与花',0],['leaves','落叶之前',3],['lake','湖面回声',5],
    ['darkroom','暗房',3],['snow','第一场雪',2],['dusk','蓝调时刻',1],
    ['gold','反射的金色',1],['table','请入座',4],['street','街角',2],
    ['line','消失点',4],['curve','两条曲线',4]
  ];
  for(const [id,title,author] of photos) {
    data.blocks.push({id,title,author,kind:'block',type:'image',image:`assets/${id}.webp`});
  }
  data.blocks.push(
    {id:'rest',title:'休止',author:5,kind:'block',type:'text',text:'一首曲子结束的地方，房间的声音才刚刚开始。'},
    {id:'walk',title:'走路的笔记',author:3,kind:'block',type:'text',text:'往相反的方向再走一遍，熟悉的路就变成了另一条。'}
  );
  const extra={form:['curve','line'], listen:['score','rest'], see:['walk','still'],
    sky:['stars','valley'], color:['brush','neon','gold']};
  for(const c of data.channels) {
    if(extra[c.id]) c.items.push(...extra[c.id]);
  }
  data.channels.push(
    {id:'rooms',kind:'channel',title:'房间与光',author:4,items:['window','marble','lamp','table','still']},
    {id:'walks',kind:'channel',title:'散步路线',author:3,items:['street','road','towers','walk','darkroom']},
    {id:'seasons',kind:'channel',title:'季节标本',author:2,items:['lake','snow','leaves','dusk','forest']}
  );
  data.wallSamples=true;
}
// 文章作为普通文字 Block 增量加入，不替换已有收藏、讨论或用户编辑。
function addArticleSamples(data) {
  const articles=[
    ['article-margin','留白不是剩下来的空间',4,'当一张海报停止解释，观看的人才有机会走进来。',
      '做海报时，我曾把留白理解为没有完成的部分。只要画面里还有一块空地，就想放进一句解释、一枚标记，或一个看起来很重要的日期。信息确实更完整了，目光却找不到入口。\n\n后来我做了一个小练习：先把所有内容排好，再逐项拿走。每拿走一项，就把纸贴到门上，退后三步看。最先消失的是装饰，接着是重复的说明。最后留下的标题和一条细线，反而让我看见纸张本身的比例。\n\n空白不是一个固定的百分比。标题旁边的空白让它更响，段落之间的空白让阅读可以换气，边缘的空白则决定这张纸像一扇窗，还是一堵墙。同样大小的空处，因为邻居不同，会产生完全不同的重量。\n\n现在我会问：这块空白让什么变得清楚？如果没有答案，它可能只是疏漏；如果它让两段话不再争抢，或者让一个微小的符号被注意到，它就在工作。设计的完成，有时发生在最后一次删除之后。'],
    ['article-walk','把散步当作一种取样',3,'不寻找漂亮的街景，只记录一条路上反复出现的细节。',
      '给自己规定一个拍摄主题，比规定一条路线更容易发现陌生的东西。上周我只拍补丁：墙上的新水泥、玻璃上的胶带、路面被填平的裂缝。平常作为背景的街道，忽然成了一本关于修理的手册。\n\n我没有立即判断哪些照片值得留下。每走过一个街口，就记下材料、颜色和大概的高度。这样做有点笨，却阻止我只挑符合审美的画面。粗糙的修补和精细的修补，都需要进入同一份记录。\n\n回到桌前，我按形状重新排列照片，而不是按拍摄顺序。不同街区的圆形补丁开始对话，同一面墙上的痕迹反而被分开。编辑不是把散步还原一次，而是寻找走路时尚未意识到的关系。\n\n下一次我准备沿原路反向走。视线的方向变了，哪些东西会再次出现？如果一个细节只能在某个角度被看见，它也许比一个随处可见的地标，更能说明我与这条路的关系。'],
    ['article-colour','一块灰色的三种身份',1,'颜色并不独自存在：把同一块灰放进不同的关系里。',
      '我剪了三块来自同一张纸的灰色方片，分别放在橙色、蓝色和白色的底纸上。明明知道它们完全相同，眼睛仍然坚持说：第一块偏冷，第二块偏暖，第三块更暗。\n\n这个练习最有用的地方，不是证明眼睛会犯错，而是提醒我配色不能只在色卡上完成。一个颜色进入画面之后，会受到面积、位置和邻近颜色的影响。独立看很温柔的粉色，铺满整张纸也可能显得很强硬。\n\n于是我开始把配色记录写成关系，而不是编号。例如：一大片安静的灰，旁边有一点像灯光的黄。这样的句子不会替代精确的颜色值，却能保存当时真正想要的感觉。以后换了纸张或屏幕，也更容易找回方向。\n\n创作时可以先保留一个颜色，只改变它周围的东西。与其不断寻找更准确的灰，不如试着让旁边的蓝退后一点。有时需要调整的并不是主角，而是它所处的环境。'],
    ['article-sound','给房间录一张肖像',5,'从冰箱的低鸣到窗缝里的风，安静也是有层次的。',
      '我第一次给工作室录音时，把所有会响的设备都关掉了。听回放，房间干净得像不存在。后来我才意识到，那些想要消除的声音，恰恰是这个空间的日常。\n\n第二次我把录音设备放在桌面，自己坐到门边。远处的车流形成连续的底，冰箱每隔一阵加入低鸣，楼上的椅子偶尔划过地面。这些声音没有明确的旋律，却有前景、背景和节奏。\n\n剪辑时我没有把每一处杂音都删掉，只缩短了一段过长的等待。过度清理会让空间失去尺度：没有远处的车，窗户就像被封住；没有脚步，房间也失去了人的高度。\n\n现在我把房间录音看作肖像，而不是素材仓库。肖像不必展示一切，但应该保留能让人认出它的细节。你可以试着录下一分钟熟悉的空间，再闭眼听：哪个声音一旦拿掉，这里就不再是这里？'],
    ['article-draft','让草稿保留一个错误',2,'过早的整齐，会不会让一个尚未长成的想法失去方向？',
      '画建筑草图时，我习惯先把线拉直。后来翻看旧本子，最有生命力的几页，往往是那些还没来得及修正的：一根偏斜的柱子，一条重复描过的边，一扇明显过大的窗。\n\n错误当然不自动等于创造。重要的是，在修正之前停一下，看看它是否提出了一个新问题。那扇过大的窗，可能让墙面失去合理的比例，也可能让我第一次想到，室内的人需要怎样的视野。\n\n我给自己设了一条临时规则：每轮草稿保留一个不确定的地方。下一轮只围绕它做三种变化，再决定留下还是删去。这样，判断不再只凭第一眼的顺不顺，而是来自几次具体的比较。\n\n草稿的价值不是比成品更自由，而是允许我们把决定推迟到有足够证据的时候。保存一处错误，就是保存一个尚未回答的问题。等到它真的没有帮助，再把线画直也不迟。']
  ];
  for(const [id,title,author,summary,text] of articles.reverse()) {
    if(!data.blocks.some(b=>b.id===id)) data.blocks.unshift({id,title,author,summary,text,kind:'block',type:'text'});
  }
  data.articleSamples=true;
}
function sampleData() {
  const blocks = [
    ['arch', '红砖之间', 2, '抬头时，建筑之间只剩下一小片蓝。'],
    ['forma', 'Forma — 03', 4, '重复、错位、旋转。给虚构的动态设计展做的系列海报。'],
    ['sea', '潮汐练习 No. 1', 5, '用粉红噪声模拟浪花拍岸的节奏。戴上耳机听。'],
    ['ways', '《观看之道》', 0, '我们从来不只看一件东西；我们总是在看事物与我们自己之间的关系。'],
    ['forest', '林间的负空间', 3, '一张被树木围起来的天空。'],
    ['blue', 'Blue System', 1, '同样的几何单元，换个方向会发生什么？'],
    ['tape', '磁带的另一面', 0, '旧物市场带回来的空白磁带。'],
    ['horizon', '山的色阶', 2, '清晨六点，远处有五层不同的灰绿。'],
    ['lamp', '灯和墙', 4, '日常物件观察 04'],
    ['night', '午夜放映', 3, '像从电影里走进了另一个城市。'],
    ['cloud', 'Cumulus', 1, '日落前七分钟。'],
    ['building', '悬浮的体量', 2, '从街角望过去的建筑切面。'],
    ['paint', '颜料笔记', 0, '黄色和红色相遇的地方。'],
    ['sound', '房间的底噪', 5, '练习前的安静时刻。']
  ].map(([id, title, author, text]) => ({
    id, title, author, text, kind:'block',
    type:id==='ways'?'text':id==='sea'?'audio':'image',
    image:id==='ways'?'':`assets/${id}.${id==='forma'?'svg':'webp'}`,
    credit:id==='ways'?'约翰·伯格':'', src:id==='sea'?'assets/tide.mp3':''
  }));
  const channels = [
    ['space','城市的褶皱',0,['arch','night','building','lamp'],'从建筑的缝隙里看城市。'],
    ['form','形式与秩序',4,['forma','blue','arch','paint'],'视觉节奏、字体与网格。'],
    ['listen','声音的形状',0,['tape','sea','sound','forest'],'能让人听见声音的图像。'],
    ['see','观看练习',3,['ways','horizon','forest','lamp'],'重看那些习以为常的东西。'],
    ['sky','天空切片',2,['cloud','horizon','arch','forest'],'抬头看。'],
    ['color','色彩样本',1,['blue','paint','cloud','night'],'从日常中取色。']
  ].map(([id,title,author,items,text])=>({id,title,author,items,text,kind:'channel'}));
  const ago = n => Date.now()-n*minute;
  function reply(author,text,refs,mins,quotes=[]) {
    return {id:uid(),author,text,refs,time:ago(mins),quotes};
  }
  const first = reply(3,'我的第一反应是想伸手摸一下墙。换成玻璃，哪怕是同一个弧度，感觉应该也会很不一样。',[],83);
  const discussions = [
    ['warm','arch',1,'如何拍出建筑的温度？','看到这张图时，我先想到的是太阳晒过的墙面。把照片转成黑白，这种感觉还会在吗？',[],126,[
      first,reply(0,'我试着遮住了蓝天，暖色好像反而没那么明显了。这个集合里也有几处类似的视角。',['space'],46),
      reply(2,'说到材质，我想起了这张。冷白色的墙也有一种被光烘热的感觉。',['building'],12,[first.id])]],
    ['loop','forma',2,'静止的线条，为什么看起来在动？','盯着中间看几秒，像不像在呼吸？想收集更多这样的图形。',[],310,[
      reply(4,'做这张的时候，每画一圈就把轴心转一点点。',['form'],205),
      reply(1,'这张只用三角形也有类似的动感。',['blue'],35)]],
    ['hear','sea',3,'闭上眼睛，你听见的是什么地方？','我以为是海，朋友说更像车窗外的雨。',[],460,[
      reply(5,'其实整段都没有现场录音。我给噪声加了两层不同周期的起伏。',[],390),
      reply(0,'我想到了小时候磁带播完之后那段空白。',['tape'],210)]],
    ['read','ways',0,'有哪张照片改变了你观看的方式？','重读伯格时，在这里停留了很久。有没有什么东西，第二次看完全不一样？',[],890,[
      reply(3,'本来看的是树，后来才发现中间的天空也有轮廓。',['forest'],520),
      reply(2,'我在收集这些轮廓。',['sky'],300)]],
    ['corners','space',4,'可以用一组局部来描述一座城市吗？','没有地标，只有一些偶然遇见的转角。',['arch'],1200,[
      reply(2,'可以试试只拍反光。',['night'],630)]],
    ['repeat','form',4,'重复到什么时候才算图案？','从这张海报里挑一个单元出来，它本身还成立吗？',['forma'],1850,[
      reply(1,'我觉得至少要能预判下一次出现的位置。',['blue'],975)]],
    ['air','listen',5,'安静的房间也有声音','想听听大家工作时周围的声音。',['sound'],2700,[
      reply(3,'窗边的树叶声，有点像潮水。',['sea'],1430)]]
  ].map(([id,source,author,title,text,refs,mins,replies])=>({id,source,author,title,text,refs,time:ago(mins),replies}));
  return {blocks,channels,discussions,following:['warm','loop','read'],notices:[
    {id:'n1',thread:'warm',reply:discussions[0].replies.at(-1).id,unread:true},
    {id:'n2',thread:'loop',reply:discussions[1].replies.at(-1).id,unread:true},
    {id:'n3',thread:'read',reply:discussions[3].replies.at(-1).id,unread:false}
  ]};
}

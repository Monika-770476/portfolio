(()=>{
'use strict';
const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const get=id=>document.getElementById(id), viewer=get('viewer');
const fonts={
 sans:'Arial,"PingFang SC","Microsoft YaHei",sans-serif',
 yahei:'"Microsoft YaHei","PingFang SC",sans-serif',
 serif:'Georgia,"Songti SC",SimSun,serif',
 kai:'KaiTi,"Kaiti SC","STKaiti",serif',
 mono:'Consolas,"Courier New",monospace'
};
const cssKeys=['fontFamily','fontSize','fontWeight','fontStyle','textDecorationLine','color','letterSpacing','lineHeight','textAlign','marginBottom','textIndent'];
const paragraphKeys=['lineHeight','textAlign','marginBottom','textIndent'];
const saved=()=>JSON.stringify({styles:state,content:portfolio});
let state=window.portfolioStyles||{},baseline=saved(),undo=[],redo=[],lastEdit='',lastTime=0;
let panel,current,range,editing=false,started=false,previousKey='',directory=null,busy=false;
const names={brandText:'网站名称',aboutLink:'导航 · 关于我',workLink:'导航 · 作品',contactLink:'导航 · 联系我',eyebrowText:'简介小标题',hello:'问候语',author:'姓名',tagline:'设计方向',description:'个人简介',email:'联系邮箱',interactionTitle:'交互设计标题',speculativeTitle:'思辨设计标题',signature:'页脚署名',toTop:'回到顶部'};
const book=new WeakMap(),bindings=new WeakMap(),defaults=new WeakMap();
let inline=null,composing=false;
const language=()=>document.documentElement?.lang==='en'?1:0;
function bind(node,owner,key){
 if(!node||!owner)return;
 if(Array.isArray(owner[key])){owner=owner[key];key=language()}
 bindings.set(node,{read:()=>owner[key]??owner[0],write:v=>{owner[key]=v}});
}
// Preserve object identities used by cards and open text fields when stepping through history.
function restore(snapshot){
 const {styles,content}=JSON.parse(snapshot);
 function patch(target,source){
  for(const k of Object.keys(target))if(!Object.hasOwn(source,k))delete target[k];
  for(const [k,v] of Object.entries(source)){
   if(v&&typeof v==='object'&&target[k]&&typeof target[k]==='object'&&Array.isArray(v)===Array.isArray(target[k]))patch(target[k],v);
   else target[k]=v;
  }
  if(Array.isArray(source))target.length=source.length;
 }
 state=styles;patch(portfolio,content);
}
function labelBinding(node,key){
 const lang=language();
 if(!defaults.has(node))defaults.set(node,node.textContent);
 const fallback=['brandText','eyebrowText','interaction.minor','speculative.minor'].includes(key)?defaults.get(node):node.textContent;
 return {read:()=>portfolio.labels?.[key]?.[lang]??fallback,write:v=>{
  const labels=portfolio.labels??={};
  (labels[key]??=[null,null])[lang]=v;
 }};
}
function bioBinding(i){
 const lang=language();
 const lines=()=>{const v=portfolio.about[lang];return Array.isArray(v)?v:v.split(/\r?\n/)};
 return {read:()=>lines()[i],write:v=>{
  const a=lines();a[i]=v;
  portfolio.about[lang]=a.some(t=>t.includes('\n'))?a:a.join('\n');
 }};
}
function register(node,key,label,group=''){
 if(!node)return;
 const old=book.get(node);
 const source=bindings.get(node)||labelBinding(node,key);
 const text=source.read();
 if(typeof text!=='string')return;
 book.set(node,{key,label,group,text,source});
 if(node.textContent!==text)node.textContent=text;
 node.dataset.typeKey=key;
 if(old||state[key]||state[group]||state['align.'+node.parentElement.parentElement.id+node.parentElement.id])paint(node);
}
function fields(){
 return [...(viewer.open?viewer:document).querySelectorAll('[data-type-key]')].filter(n=>n.getClientRects().length&&book.has(n));
}
function style(node,values){
 for(const k of cssKeys)if(values[k]!=null)node.style[k]=k==='fontFamily'?fonts[values[k]]||'':values[k];
}
function parts(data,text){
 return (data?.ranges||[]).filter(r=>r.text===text.slice(r.start,r.end)&&r.end<=text.length);
}
function paint(node){
 const info=book.get(node);
 const {key,group}=info,text=info.text=info.source.read();
 if(node===inline)return;
 const data=state[key]||{},base={...state[group]?.style,...data.style};
 for(const k of cssKeys)node.style[k]='';
 style(node,base);
 const parent=node.parentElement;
 if(parent.id==='title'||parent.classList.contains('heading')){
  const alignment=state['align.'+parent.parentElement.id+parent.id]?.style?.textAlign||'';
  if(parent.id==='title')parent.style.textAlign=alignment;
  else parent.style.justifyContent=({left:'flex-start',center:'center',right:'flex-end'})[alignment]||'';
 }
 const runs=parts(data,text);
 if(!runs.length){
  if(node.children.length||node.textContent!==text)node.textContent=text;
  return;
 }
 const breaks=[...new Set([0,text.length,...runs.flatMap(r=>[r.start,r.end])])].sort((a,b)=>a-b);
 const fragment=document.createDocumentFragment();
 for(let i=1;i<breaks.length;i++){
  const from=breaks[i-1],to=breaks[i],span=document.createElement('span');
  span.textContent=text.slice(from,to);
  for(const r of runs)if(r.start<=from&&r.end>=to)style(span,r.style);
  fragment.append(span);
 }
 node.replaceChildren(fragment);
}
function redraw(){
 for(const n of document.querySelectorAll('[data-type-key]'))paint(n);
 syncLabels();
}
function syncLabels(){
 const mail=get('contactLink');
 if(mail)mail.href=get('contact').href='mailto:'+portfolio.email;
 const author=tr(portfolio.author);
 if(get('author'))document.title=(language()?'Intelligent Products & Speculative Design':'智能产品设计与思辨设计')+' | '+author;
 if(editing){
  const target=get('typeTarget');
  target.targets?.forEach((node,i)=>{
   const info=book.get(node);
   if(target.options?.[i])target.options[i].text=info.label+' · '+info.text.trim().slice(0,19)+(info.text.length>19?'…':'');
  });
  for(const option of get('typePage').options||[]){
   const p=portfolio.projects.find(p=>p.id===option.value);
   if(p)option.text=tr(p.title);
  }
 }
}
function home(){
 for(const [id,label] of Object.entries(names)){
  if(['author','tagline','email'].includes(id))bind(get(id),portfolio,id);
  if(id==='signature'&&get(id)){
   const source=labelBinding(get(id),id);
   bindings.set(get(id),{...source,read:()=>portfolio.labels?.signature?.[language()]??('© '+new Date().getFullYear()+' '+(tr(portfolio.author)||'Design Portfolio'))});
  }
  if(id==='description'&&get(id).children.length){
   Array.from(get(id).children).forEach((n,i)=>{
    bindings.set(n,bioBinding(i));register(n,'bio.'+i,'个人简介 · 第'+(i+1)+'段','description');
   });
  }else register(get(id),id,label);
 }
 for(const key of ['interaction','speculative'])register(get(key).querySelector('.minor'),key+'.minor','板块英文副标题');
 for(const p of portfolio.projects){
  const card=document.querySelector('.card.'+CSS.escape(p.id));
  if(!card)continue;
  for(const [sel,id,label] of [['.headline','headline','一级 · 标题'],['.workName','title','二级 · 作品名称'],['.workDate','date','二级 · 日期'],['.tags','tags','三级 · 关键词']]){
   const n=card.querySelector(sel);
   if(n){bind(n,p,id==='headline'&&p.headline==null?'title':id);register(n,p.id+'.'+id,label,'cards.'+id)}
  }
 }
 if(!started){
  started=true;
  if(local){
   get('editType').hidden=false;
   get('editType').onclick=start;
   if(location.hash==='#edit-type')start();
  }
 }else if(editing)showPanel(current?.dataset.typeKey);
}
function project(id){
 const p=portfolio.projects.find(item=>item.id===id);
 if(p){
  if(p.images?.length&&!p.video)bind(get('kind'),p,'title');
  else bindings.delete(get('kind'));
  bind(get('name'),p,p.detailTitle!=null?'detailTitle':'title');
  bind(viewer.querySelector('.lead'),p,'intro');
  bind(viewer.querySelector('.projectMeta'),p,'meta');
 }
 register(get('kind'),id+'.bar','弹窗标题');
 register(get('name'),id+'.name','作品详情标题');
 register(viewer.querySelector('.lead'),id+'.lead','项目简介');
 register(viewer.querySelector('.projectMeta'),id+'.meta','项目说明');
 viewer.querySelectorAll('.links a').forEach((n,i)=>register(n,id+'.link.'+i,'附件入口'));
 const textNodes=viewer.querySelector('.study')?
  '.study > h3,.study > p,.study ul strong,.study ul span,.study ol li,.study th:not(.linkedCell),.study td:not(.linkedCell),.study .reference':'.copy > *';
 viewer.querySelectorAll(textNodes).forEach((n,i)=>{
  const h=n.tagName==='H3';
  register(n,id+'.text.'+i,h?'小标题':'正文',id+(h?'.headings':'.body'));
 });
 register(viewer.querySelector('.next strong'),id+'.next','下一个作品');
 if(editing){
  if(!viewer.contains(current))previousKey=current?.dataset.typeKey;
  showPanel(id+'.name');
 }
}
function returnHome(){if(editing)showPanel(previousKey)}
window.typeEditor={home,project,returnHome,bind};
if(!local)return;
function start(){
 if(!panel)build();
 editing=true;
 document.body.classList.add('typesetting');
 showPanel(get('description').children.length?'bio.0':'description');
 get('about').scrollIntoView({block:'start'});
}
function showPanel(key){
 (viewer.open?viewer:document.body).append(panel);
 panel.hidden=false;
 const all=fields(),selector=get('typeTarget');
 get('typePage').value=viewer.open?viewer.dataset.editProject||'':'';
 selector.replaceChildren();
 all.forEach((n,i)=>{
  const {label,text}=book.get(n);
  const snippet=text.trim().slice(0,19);
  selector.add(new Option(label+' · '+snippet+(text.length>20?'…':''),String(i)));
 });
 selector.onchange=()=>{const n=all[Number(selector.value)];select(n);n.scrollIntoView({block:'center',behavior:'instant'})};
 selector.targets=all;
 select(all.find(n=>n.dataset.typeKey===key)||all[0]);
 syncLabels();
}
function select(n,selection=null){
 if(!n)return;
 if(inline&&inline!==n)finishInline();
 current?.classList.remove('typeChosen');
 current=n;range=selection;
 n.classList.add('typeChosen');
 get('typeTarget').selectedIndex=get('typeTarget').targets.indexOf(n);
 get('typeGroup').checked=false;
 get('typeGroupLabel').hidden=!book.get(n).group;
 const info=book.get(n);
 const input=get('typeContent');
 input.value=info.text;
 get('typeFieldLabel').textContent=info.label;
 input.scrollTop=0;
 get('typeGroupName').textContent=info.group==='description'?'统一调整个人简介的全部正文':info.group.startsWith('cards.')?'统一调整所有卡片的'+info.label.split(' · ').pop():n.tagName==='H3'?'统一调整本作品的所有小标题':'统一调整本作品的全部正文';
 lastEdit='';refresh();
}
function selectionOf(n){
 const s=window.getSelection();
 if(!s?.rangeCount||s.isCollapsed)return null;
 const r=s.getRangeAt(0);
 if(!n.contains(r.startContainer)||!n.contains(r.endContainer))return null;
 const head=r.cloneRange();head.selectNodeContents(n);head.setEnd(r.startContainer,r.startOffset);
 const start=head.toString().length,end=start+r.toString().length;
 return start<end?{start,end,text:n.textContent.slice(start,end)}:null;
}
// A text insertion shifts formatting after the edit and keeps formatting on replaced words.
function shiftRanges(key,oldText,text){
 const data=state[key];
 if(!data?.ranges?.length)return;
 let start=0,tail=0;
 while(start<Math.min(oldText.length,text.length)&&oldText[start]===text[start])start++;
 while(tail<Math.min(oldText.length,text.length)-start&&oldText.at(-1-tail)===text.at(-1-tail))tail++;
 const before=oldText.length-tail,after=text.length-tail,delta=after-before;
 data.ranges=parts(data,oldText).flatMap(r=>{
  let a=r.start,b=r.end;
  if(a>=before){a+=delta;b+=delta}
  else if(b>start){
   a=a<=start?a:(b>before?after:start);
   b=b>=before?b+delta:(r.start<start?start:after);
   if(start<r.start&&before>r.end)return [];
  }
  return a<b?[{...r,start:a,end:b,text:text.slice(a,b)}]:[];
 });
}
function writeText(value){
 if(!current||busy)return;
 const info=book.get(current);
 if(info.text===value)return;
 begin('text:'+info.key);
 range=null;
 get('typeGroup').checked=false;
 info.source.write(value);
 for(const n of document.querySelectorAll('[data-type-key]')){
  const field=book.get(n);
  if(!field)continue;
  const text=field.source.read();
  if(text===field.text)continue;
  shiftRanges(field.key,field.text,text);
  paint(n);
 }
 if(inline)get('typeContent').value=value;
 syncLabels();
 get('typeMessage').textContent='';
 refresh();
}
function finishInline(){
 if(!inline)return;
 const n=inline;
 if(composing)writeText(n.innerText);
 inline=null;composing=false;
 n.removeAttribute('contenteditable');
 n.oninput=n.onblur=n.oncompositionstart=n.oncompositionend=null;
 paint(n);lastEdit='';
}
function startInline(n,e){
 if(busy||inline===n)return;
 select(n);
 const point=document.caretPositionFromPoint?.(e.clientX,e.clientY);
 const caret=point?null:document.caretRangeFromPoint?.(e.clientX,e.clientY);
 const node=point?.offsetNode||caret?.startContainer,pos=point?.offset??caret?.startOffset;
 inline=n;
 n.setAttribute('contenteditable','plaintext-only');
 n.focus({preventScroll:true});
 if(node&&n.contains(node))window.getSelection().collapse(node,pos);
 else window.getSelection().selectAllChildren(n);
 n.oncompositionstart=()=>{composing=true};
 n.oncompositionend=()=>{composing=false;writeText(n.innerText)};
 n.oninput=()=>{if(!composing)writeText(n.textContent?n.innerText:'')};
 n.onblur=finishInline;
}
document.addEventListener('dblclick',e=>{
 if(!editing||panel.contains(e.target))return;
 const n=e.target.closest('[data-type-key]');
 if(!n||!book.has(n))return;
 e.preventDefault();e.stopPropagation();startInline(n,e);
},true);
document.addEventListener('click',e=>{
 if(!editing||panel.contains(e.target))return;
 const n=e.target.closest('[data-type-key]');
 if(!n)return;
 e.preventDefault();e.stopPropagation();
 if(inline===n)return;
 select(n,selectionOf(n));
},true);
document.addEventListener('selectionchange',()=>{
 if(!editing||composing||document.activeElement===get('typeContent'))return;
 if(inline){
  range=selectionOf(inline);
  refresh();
  return;
 }
 const s=window.getSelection(),node=s?.anchorNode?.parentElement?.closest('[data-type-key]');
 if(node&&book.has(node)){
  const selected=selectionOf(node);
  if(selected)select(node,selected);
 }
});
const groupMode=()=>!!book.get(current).group&&get('typeGroup').checked;
function scope(){
 const {key,group}=book.get(current);
 return groupMode()?[...document.querySelectorAll('[data-type-key]')].filter(n=>book.get(n).group===group):[current];
}
function begin(change){
 const now=Date.now();
 if(lastEdit!==change||now-lastTime>650||!change){undo.push(saved());if(undo.length>80)undo.shift()}
 lastEdit=change;lastTime=now;redo=[];
}
function change(k,value,merge=false){
 if(busy||!current)return;
 begin(merge?k:'');
 const info=book.get(current);
 const all=scope();
 if(range&&!paragraphKeys.includes(k)&&!groupMode()){
  const data=state[info.key]??={};
  const runs=data.ranges??=[];
  const last=runs.at(-1);
  if(last&&last.start===range.start&&last.end===range.end&&range.text===last.text)last.style[k]=value;
  else runs.push({...range,style:{[k]:value}});
 }else{
  let key=groupMode()?info.group:info.key;
  const parent=current.parentElement;
  if(k==='textAlign'&&(parent.id==='title'||parent.classList.contains('heading')))key='align.'+parent.parentElement.id+parent.id;
  const data=state[key]??={};(data.style??={})[k]=value;
  for(const n of all){
   const child=state[book.get(n).key];
   if(groupMode()&&child?.style)delete child.style[k];
   if(child?.ranges)child.ranges=child.ranges.filter(r=>{delete r.style[k];return Object.keys(r.style).length});
  }
 }
 for(const n of all)paint(n);
 refresh();
}
function refresh(){
 const info=book.get(current);
 const pick=range&&!groupMode()?range:null;
 if(CSS.highlights&&window.Highlight){
  CSS.highlights.delete('selected-text');
  if(pick){
   const walker=document.createTreeWalker(current,NodeFilter.SHOW_TEXT),mark=document.createRange();
   let at=0,n;
   while((n=walker.nextNode())){
    const end=at+n.length;
    if(pick.start>=at&&pick.start<end)mark.setStart(n,pick.start-at);
    if(pick.end>at&&pick.end<=end){mark.setEnd(n,pick.end-at);break}
    at=end;
   }
   CSS.highlights.set('selected-text',new Highlight(mark));
  }
 }
 const source=pick?[...current.children].find(s=>{
  const r=document.createRange();r.selectNodeContents(current);r.setEndBefore(s);return r.toString().length===pick.start
 }):null;
 const cs=getComputedStyle(source||current),block=getComputedStyle(current);
 const fmt=state[groupMode()?info.group:info.key]?.style||{};
 const size=parseFloat(cs.fontSize);
 const color=(cs.color.match(/\d+/g)||[]).slice(0,3).map(c=>Number(c).toString(16).padStart(2,'0')).join('');
 const set=(id,v)=>{if(document.activeElement!==get(id))get(id).value=v};
 set('typeColor','#'+color);
 set('typeSize',Math.round(size*10)/10);
 set('typeSpacing',parseFloat(cs.letterSpacing)||0);
 set('typeHeight',Math.round(parseFloat(block.lineHeight)/parseFloat(block.fontSize)*100)/100||1.5);
 set('typeGap',parseFloat(block.marginBottom)||0);
 set('typeIndent',Math.round((parseFloat(block.textIndent)||0)/parseFloat(block.fontSize)*10)/10);
 set('typeFont',parts(state[info.key],info.text).filter(r=>pick&&r.start<=pick.start&&r.end>=pick.end&&r.style.fontFamily).at(-1)?.style.fontFamily||fmt.fontFamily||state[info.group]?.style?.fontFamily||'');
 const active={fontWeight:parseFloat(cs.fontWeight)>=600,fontStyle:cs.fontStyle==='italic',textDecorationLine:cs.textDecorationLine.includes('underline')};
 panel.querySelectorAll('[data-toggle]').forEach(b=>b.setAttribute('aria-pressed',active[b.dataset.toggle]));
 const parent=current.parentElement;
 const align=state['align.'+parent.parentElement.id+parent.id]?.style?.textAlign||block.textAlign;
 panel.querySelectorAll('[data-align]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.align===(align==='start'?'left':align)));
 get('typeScope').textContent=pick?'已选「'+pick.text.slice(0,18)+(pick.text.length>18?'…':'')+'」 · 行距和对齐应用于整段':groupMode()?'同类文字仅同步格式':'双击网页文字直接修改，或在上方输入。拖选文字可调整局部格式。';
 get('typeClearRange').hidden=!pick;
 get('typeUndo').disabled=!undo.length;get('typeRedo').disabled=!redo.length;
 get('typeStatus').textContent=saved()===baseline?'已同步':'未保存';
 get('typeSave').disabled=saved()===baseline||busy;
}
function travel(from,to){
 if(!from.length||busy)return;
 finishInline();range=null;
 to.push(saved());restore(from.pop());lastEdit='';redraw();
 get('typeContent').value=book.get(current).text;
 get('typeMessage').textContent='';refresh();
}
function reset(){
 if(busy)return;
 begin('');
 const info=book.get(current),parent=current.parentElement;
 if(range&&!groupMode()){
  const data=state[info.key];
  if(data?.ranges)data.ranges=data.ranges.flatMap(r=>{
   const result=[];
   for(const [a,b] of [[r.start,Math.min(range.start,r.end)],[Math.max(range.end,r.start),r.end]]){
    if(a<b)result.push({start:a,end:b,text:info.text.slice(a,b),style:{...r.style}});
   }
   return result;
  });
 }else{
  for(const n of scope())delete state[book.get(n).key];
  if(groupMode())delete state[info.group];
  if(parent.id==='title'||parent.classList.contains('heading'))delete state['align.'+parent.parentElement.id+parent.id];
 }
 redraw();refresh();
}
function siteFiles(){
 const base=JSON.parse(baseline);
 return [
  {name:'content.js',prefix:'const portfolio = ',value:portfolio,original:base.content},
  {name:'typography.js',prefix:'window.portfolioStyles = ',value:state,original:base.styles}
 ].map(f=>({...f,out:f.prefix+JSON.stringify(f.value,null,2)+';\n',changed:JSON.stringify(f.value)!==JSON.stringify(f.original)}));
}
function download(index){
 const f=siteFiles()[index];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([f.out],{type:'text/javascript;charset=utf-8'}));a.download=f.name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 const other=siteFiles()[1-index];
 get('typeMessage').textContent='请用下载的 '+f.name+' 替换 portfolio 中的同名文件。'+(other.changed?'同时导出并替换 '+other.name+'。':'');
}
async function writeFile(file,text){
 const stream=await file.createWritable();
 try{await stream.write(text);await stream.close()}
 catch(error){try{await stream.abort()}catch{}throw error}
}
async function save(){
 if(busy)return;
 finishInline();
 if(saved()===baseline)return;
 const files=siteFiles();
 if(!window.showDirectoryPicker){
  const changed=files.filter(f=>f.changed);
  if(changed.length===1)download(files.indexOf(changed[0]));
  else get('typeMessage').textContent='请分别导出文字和格式，替换 portfolio 内的 content.js 和 typography.js。';
  return;
 }
 busy=true;get('typeContent').readOnly=true;get('typeSave').disabled=true;
 get('typeMessage').textContent='请选择本网站的 portfolio 文件夹。';
 const written=[];
 try{
  if(!directory)directory=await window.showDirectoryPicker({mode:'readwrite'});
  for(const f of files){
   f.handle=await directory.getFileHandle(f.name);
   f.old=await (await f.handle.getFile()).text();
   const raw=f.old.trim();
   let same=false;
   try{
    same=raw.startsWith(f.prefix)&&raw.endsWith(';')&&JSON.stringify(JSON.parse(raw.slice(f.prefix.length,-1)))===JSON.stringify(f.original);
   }catch{}
   if(!same)throw Error(f.name+' 已变化，请核对文件夹或先导出修改，再刷新页面。');
  }
  for(const f of files.filter(f=>f.changed)){
   if(await (await f.handle.getFile()).text()!==f.old)throw Error(f.name+' 已变化，停止保存。');
   await writeFile(f.handle,f.out);written.push(f);
   if(await (await f.handle.getFile()).text()!==f.out)throw Error('写入后校验失败，请检查 '+f.name);
  }
  baseline=saved();get('typeMessage').textContent='已保存到本地网站，刷新或重新打开即可查看。';
 }catch(err){
  directory=null;
  const failed=[];
  for(const f of written.reverse()){
   try{
    if(await (await f.handle.getFile()).text()!==f.out)throw Error();
    await writeFile(f.handle,f.old);
   }catch{failed.push(f.name)}
  }
  get('typeMessage').textContent=failed.length?'保存不完整，请核对 '+failed.join('、')+'。':err.name==='AbortError'?'已取消保存，修改仍在当前页面。':err.name==='NotFoundError'?'请选择包含 index.html 的 portfolio 文件夹。':err.name==='Error'?err.message:'无法写入。请使用下方的导出功能。';
 }finally{busy=false;get('typeContent').readOnly=false;refresh()}
}
window.addEventListener('beforeunload',e=>{if(saved()!==baseline){e.preventDefault();e.returnValue=''}});
function exit(){
 if(busy)return;
 if(saved()!==baseline&&!confirm('放弃未保存的文字和格式修改并退出？'))return;
 finishInline();restore(baseline);undo=[];redo=[];lastEdit='';
 redraw();editing=false;current?.classList.remove('typeChosen');panel.hidden=true;
 CSS.highlights?.delete('selected-text');
 document.body.classList.remove('typesetting');
 get('typeMessage').textContent='';
}

function build(){
 panel=document.createElement('aside');panel.id='typePanel';panel.lang='zh-CN';
 panel.setAttribute('aria-label','文字与格式编辑器');
 panel.innerHTML=`
 <div class="tpHead"><strong>编辑文字</strong><small id="typeStatus" role="status"></small><button id="typeExit">退出</button></div>
 <div class="tpBody">
 <select id="typePage" aria-label="切换页面"><option value="">首页</option></select>
 <div class="tpLine"><label for="typeTarget">编辑位置</label><button id="typeClearRange">选中整段</button></div>
 <select id="typeTarget"></select>
 <div class="tpContentLabel"><label id="typeFieldLabel" for="typeContent">文字内容</label><button id="typeLocate">定位原文</button></div>
 <textarea id="typeContent" aria-label="文字内容" rows="4" spellcheck="false" placeholder="输入文字，在网页上实时预览"></textarea>
 <p id="typeScope"></p>
 <label id="typeGroupLabel"><input type="checkbox" id="typeGroup"><span id="typeGroupName"></span></label>
 <div class="tpLine"><b>字体</b><button id="typeReset">清除所选格式</button></div>
 <div class="tpPair"><select id="typeFont" aria-label="字体">
 <option value="">默认字体</option><option value="sans">无衬线</option><option value="yahei">微软雅黑</option>
 <option value="serif">宋体</option><option value="kai">楷体</option><option value="mono">等宽</option></select>
 <label class="tpInput"><input id="typeSize" aria-label="字号" type="number" step="0.5" min="10" max="120"><span>px</span></label></div>
 <div class="tpTools"><button data-toggle="fontWeight" title="加粗" aria-label="加粗"><strong>B</strong></button><button data-toggle="fontStyle" title="斜体" aria-label="斜体"><i>I</i></button><button data-toggle="textDecorationLine" title="下划线" aria-label="下划线"><u>U</u></button>
 <label class="tpColor">字色<input id="typeColor" aria-label="字色" type="color"></label></div>
 <div class="tpSwatches"></div>
 <div class="tpLine"><b>段落</b></div>
 <div class="tpTools"><button data-align="left">左对齐</button><button data-align="center">居中</button><button data-align="right">右对齐</button><button data-align="justify">两端</button></div>
 <div class="tpNumbers">
 <label>行高 · 倍<input id="typeHeight" type="number" min="1" max="4" step="0.1"></label>
 <label>字距 · px<input id="typeSpacing" type="number" min="-3" max="20" step="0.5"></label>
 <label>段后 · px<input id="typeGap" type="number" min="0" max="120" step="2"></label>
 <label>首行缩进 · 字<input id="typeIndent" type="number" min="0" max="6" step="0.5"></label>
 </div>
 <div class="tpLine"><b>手动导出</b><button id="typeExportText">导出文字</button><button id="typeExport">导出格式</button></div>
 </div>
 <div class="tpBottom"><div class="tpActions"><button id="typeUndo" title="撤销 Ctrl+Z">撤销</button><button id="typeRedo" title="重做 Ctrl+Y">重做</button><button id="typeSave" title="保存 Ctrl+S">保存到网站</button></div><p id="typeMessage" role="status"></p></div>`;
 document.body.append(panel);
 for(const p of portfolio.projects){
  if(!p.pending&&!directLink(p))get('typePage').add(new Option(tr(p.title),p.id));
 }
 get('typePage').onchange=e=>{
  if(!e.target.value){viewer.close();return}
  const p=portfolio.projects.find(p=>p.id===e.target.value);
  if(p)openProject(p);
 };
 const colors=['#121316','#555b66','#9299a6','#224cff','#633cc8','#00775d','#c23a29','#ffffff'];
 for(const color of colors){
  const b=document.createElement('button');b.title=color;b.setAttribute('aria-label','字色 '+color);
  b.style.backgroundColor=color;b.onclick=()=>change('color',color);panel.querySelector('.tpSwatches').append(b);
 }
 get('typeColor').oninput=e=>change('color',e.target.value,true);
 get('typeFont').onchange=e=>change('fontFamily',e.target.value);
 for(const [id,k,unit] of [['Size','fontSize','px'],['Height','lineHeight',''],['Gap','marginBottom','px'],['Spacing','letterSpacing','px'],['Indent','textIndent','em']]){
  const input=get('type'+id);
  input.oninput=()=>{if(input.value!==''&&Number(input.value)>=Number(input.min)&&Number(input.value)<=Number(input.max))change(k,Number(input.value)+unit,true)};
  input.onblur=()=>{lastEdit='';refresh()};
 }
 const switches={fontWeight:['400','700'],fontStyle:['normal','italic'],textDecorationLine:['none','underline']};
 panel.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>change(b.dataset.toggle,switches[b.dataset.toggle][b.getAttribute('aria-pressed')==='true'?0:1]));
 panel.querySelectorAll('[data-align]').forEach(b=>b.onclick=()=>change('textAlign',b.dataset.align));
 get('typeGroup').onchange=()=>{range=null;refresh()};
 get('typeClearRange').onclick=()=>{window.getSelection()?.removeAllRanges();select(current)};
 get('typeReset').onclick=reset;
 get('typeUndo').onclick=()=>travel(undo,redo);
 get('typeRedo').onclick=()=>travel(redo,undo);
 const content=get('typeContent');
 content.onselect=()=>{
  if(document.activeElement!==content)return;
  const start=content.selectionStart,end=content.selectionEnd;
  const text=book.get(current).text;
  const offset=i=>text.split(/\r\n/).length===1?i:i+content.value.slice(0,i).split('\n').length-1;
  range=end>start?{start:offset(start),end:offset(end),text:text.slice(offset(start),offset(end))}:null;
  refresh();
 };
 content.oninput=e=>{if(!e.isComposing)writeText(content.value)};
 content.oncompositionend=()=>writeText(content.value);
 content.onblur=()=>{lastEdit=''};
 get('typeLocate').onclick=()=>current.scrollIntoView({block:'center',behavior:'instant'});
 get('typeExportText').onclick=()=>download(0);
 get('typeExport').onclick=()=>download(1);get('typeSave').onclick=save;get('typeExit').onclick=exit;
 document.addEventListener('keydown',e=>{
  if(!editing||e.isComposing||composing)return;
  if(inline&&e.key==='Escape'){e.preventDefault();inline.blur();return}
  if(!(e.ctrlKey||e.metaKey))return;
  const k=e.key.toLowerCase();
  if(k==='s'){e.preventDefault();save();return}
  if(e.target.matches('input,select'))return;
  if(k==='z'||k==='y'){e.preventDefault();if(k==='y'||e.shiftKey)travel(redo,undo);else travel(undo,redo)}
 });
}
})();

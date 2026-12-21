const $=id=>document.getElementById(id), viewer=$('viewer'), detail=$('detail');
let lang=0,shown=[];
const tr=t=>Array.isArray(t)?(t[lang]||t[0]):t;
const l=(zh,en)=>lang?en:zh;
const el=(tag,cls='',value='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=value;return n};
function draw(){
 document.documentElement.lang=l('zh-CN','en');
 const author=tr(portfolio.author);
 document.title=l('智能产品设计与思辨设计','Intelligent Products & Speculative Design')+' | '+(author||'Portfolio');
 $('language').lastElementChild.textContent=l('EN','中');
 $('language').ariaLabel=l('Switch to English','切换中文');
 $('workLink').textContent=l('作品','Work');$('aboutLink').textContent=l('关于我','About');
 $('contactLink').textContent=l('联系我','Contact');
 $('contactLink').hidden=$('contact').hidden=!portfolio.email;
 $('email').textContent=portfolio.email;
 $('contact').href=$('contactLink').href='mailto:'+portfolio.email;
 $('hello').textContent=author?l('你好，我是','Hi, I’m '):l('你好！','Hello!');
 $('author').textContent=author;
 $('tagline').textContent=tr(portfolio.tagline);
 $('interactionTitle').textContent=l('交互设计','Interaction Design');
 $('speculativeTitle').textContent=l('思辨设计','Speculative Design');
 const bio=tr(portfolio.about);
 $('description').replaceChildren(...(Array.isArray(bio)?bio:bio.split(/\r?\n/)).map(line=>el('p','bioParagraph',line)));
 $('signature').textContent='© '+new Date().getFullYear()+' '+(author||'Design Portfolio');
 $('toTop').textContent=l('回到顶部','Back to top');
 $('close').ariaLabel=l('关闭','Close');
 const groups={interaction:[],speculative:[]};
 for(const p of portfolio.projects){
  const category=Array.isArray(p.category)?p.category[0]:p.category;
  groups[category==='思辨设计'?'speculative':'interaction'].push(p);
 }
 for(const [id,projects] of Object.entries(groups)){
  $(id+'Projects').replaceChildren(...projects.map(projectCard));
 }
 shown=[...groups.interaction,...groups.speculative].filter(p=>!p.pending);
 globalThis.typeEditor?.home();
}
function directLink(p){
 return !p.cover&&!p.video&&!p.images?.length&&!p.intro&&!p.sections?.length&&!p.paragraphs&&!p.pdf&&!p.ppt&&!p.document&&(p.web||p.figma);
}
function external(url,cls,label){
 const a=el('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function projectCard(p){
 const url=directLink(p);
 const card=url?external(url,'card '+p.id,''):el(p.pending?'div':'button','card '+p.id+(p.pending?' pending':''));
 const cover=el('span','cover');
 if(p.pending){
  cover.setAttribute('aria-hidden','true');
 }else if(p.cover||p.images?.length){
  const image=el('img');image.src=p.cover||p.images[0];image.alt='';image.loading='lazy';image.decoding='async';cover.append(image);
 }else if(p.video){
  const video=el('video');video.muted=true;video.playsInline=true;video.preload='metadata';video.src=p.video+'#t=20';video.setAttribute('aria-hidden','true');cover.append(video);
 }
 if(cover.childElementCount)card.append(cover);
 const info=el('span','cardInfo'),row=el('span','cardRow');
 info.append(el('strong','headline',tr(p.headline??p.title)));
 if(p.headline!=null)row.append(el('span','workName',tr(p.title)));
 if(p.date!=null)row.append(el('span','workDate',tr(p.date)));
 if(row.childElementCount)info.append(row);
 if(p.tags!=null)info.append(el('span','tags',tr(p.tags)));
 card.append(info);
 if(!p.pending&&!url)card.onclick=()=>openProject(p);
 return card;
}


function showBoards(p){
 const count=p.images.length;
 for(const [index,src] of p.images.entries()){
  const sheet=el('div','sheet'),image=el('img','slide');
  image.alt=tr(p.captions?.[index])||tr(p.title)+' '+(index+1);
  image.draggable=false;
  image.decoding='async';
  if(index>1)image.loading='lazy';
  image.src=src;
  sheet.append(image);detail.append(sheet);
 }
 detail.onscroll=()=>{
  const before=detail.querySelector('.preface')?.offsetHeight||0;
  const index=Math.max(0,Math.min(count-1,Math.round((detail.scrollTop-before)/(detail.clientHeight||1))));
  const label=(index+1)+' / '+count;
  if($('position').textContent!==label)$('position').textContent=label;
 };
}
function showWriteup(copy,blocks){
 copy.lang='zh-CN';
 copy.className+=' study';
 const bind=(node,owner,key)=>{globalThis.typeEditor?.bind(node,owner,key);return node};
 for(const block of blocks){
  const [type,value]=block;
  if(type==='list'){
   const list=el('ul');
   for(const entry of value){
    const [key,text,url]=entry;
    const item=el('li');
    if(key)item.append(bind(el(url?'span':'strong','',key),entry,0));
    item.append(bind(url?external(url,'reference',text):el('span','',text),entry,1));
    list.append(item);
   }
   copy.append(list);
  }else if(type==='table'){
   const table=el('table'),head=el('thead'),body=el('tbody');
   for(const [i,row] of value.entries()){
    const tr=el('tr');
    for(const [j,text] of row.entries()){
     const linked=Array.isArray(text);
     const cell=el(i&&j?'td':'th',linked?'linkedCell':'',linked?'':text);
     if(linked)cell.append(bind(external(text[1],'reference',text[0]),text,0));
     else bind(cell,row,j);
     if(!i||!j)cell.scope=i?'row':'col';
     tr.append(cell);
    }
    (i?body:head).append(tr);
   }
   table.append(head,body);
   copy.append(table);
  }else if(type==='steps'){
   const steps=el('ol','steps');
   value.forEach((text,i)=>steps.append(bind(el('li','',text),value,i)));
   copy.append(steps);
  }else copy.append(bind(el(type==='heading'?'h3':'p',type,value),block,1));
 }
}
// Only the visible prototype can request a resize. Local files have opaque origins.
globalThis.addEventListener?.('message',event=>{
 const frame=detail.querySelector('.prototype');
 if(!frame||event.source!==frame.contentWindow)return;
 if(location.protocol!=='file:'&&event.origin!==location.origin)return;
 if(event.data?.type==='igotyou-resize'&&Number.isFinite(event.data.height)){
  frame.style.height=Math.max(320,Math.min(2400,event.data.height))+'px';
 }else if(event.data?.type==='igotyou-stage'){
  const top=frame.getBoundingClientRect().top-detail.getBoundingClientRect().top;
  if(top<0||top+frame.offsetHeight>detail.clientHeight)detail.scrollTop+=top-8;
 }
});
function openProject(p){
 const gallery=!!p.images?.length&&!p.video;
 detail.onscroll=null;
 detail.replaceChildren();
 viewer.setAttribute('data-view',gallery?'gallery':'project');
 viewer.setAttribute('aria-labelledby',gallery?'kind':'name');
 detail.setAttribute('aria-labelledby',gallery?'kind':'name');
 $('kind').textContent=gallery?tr(p.title):tr(p.category)+'   /   '+tr(p.format);
 $('position').hidden=!gallery;
 if(!gallery){
  const name=el('h2','',tr(p.detailTitle||p.title));name.id='name';
  detail.append(name);
 }
 const before=gallery?el('div','preface'):detail;
 if(p.intro!=null)before.append(el('p','lead',tr(p.intro)));
 if(p.meta!=null)before.append(el('p','projectMeta',tr(p.meta)));
 const links=el('div','links');
 function link(url,label){
   links.append(external(url,'action',label));
 }
 if(p.web)link(p.web,l('进入网页体验','Launch experience'));
 if(p.figma)link(p.figma,l('在 Figma 查看','View in Figma'));
 if(p.pdf&&!gallery)link(p.pdf,l('查看完整 PDF','Open PDF'));
 if(links.childElementCount)before.append(links);
 if(gallery){
  if(before.childElementCount)detail.append(before);
  showBoards(p);
 }
 if(p.embed){
  const frame=el('iframe','prototype');
  frame.title=tr(p.detailTitle||p.title);
  frame.src=p.embed+'?embedded=1';
  frame.allow='autoplay';
  detail.append(frame);
 }else if(p.video){
  const v=el('video');v.controls=true;v.preload='metadata';v.playsInline=true;v.src=p.video;if(p.cover)v.poster=p.cover;v.ariaLabel=tr(p.title);
  detail.append(v);
 }else if(!gallery&&p.cover){
  const img=el('img','visual');img.src=p.cover;img.alt=tr(p.coverAlt||p.title);
  if(p.web||p.figma){const a=el('a');a.href=p.web||p.figma;a.target='_blank';a.rel='noopener noreferrer';a.append(img);detail.append(a)}else detail.append(img)
 }
 const body=gallery?el('div','supplement'):detail;
 const copy=el('div','copy');
 if(p.writeup)showWriteup(copy,p.writeup);
 if(p.paragraphs){
  copy.lang='zh-CN';
  const headings=new Set([0,20,26,33,40,41,47,49,53,60]);
  p.paragraphs.forEach((text,i)=>{
   const node=el(headings.has(i)?'h3':'p','original',text);
   globalThis.typeEditor?.bind(node,p.paragraphs,i);copy.append(node);
  });
 }
 for(const pair of p.sections||[])pair.forEach((text,i)=>{
  const node=el(i?'p':'h3','',tr(text));
  globalThis.typeEditor?.bind(node,pair,i);copy.append(node);
 });
 if(copy.childElementCount)body.append(copy);
 if(p.document||p.ppt){
  const files=el('div','links originals');
  if(p.document){
   const doc=el('a','action',l('下载作品阐释原件','Download original DOCX'));
   doc.href=p.document;doc.download=p.document.split('/').pop();files.append(doc);
  }
  if(p.ppt)files.append(external(p.ppt,'action',l('下载作品阐释 PPT','Download presentation')));
  body.append(files);
 }
 if(gallery&&body.childElementCount)detail.append(body);
 if(!gallery&&shown.length>1){
   const next=shown[(shown.indexOf(p)+1)%shown.length],url=directLink(next);
   const b=url?external(url,'next',l('下一个作品 · 打开网页','Next project · Open site')):el('button','next',l('下一个作品','Next project'));
   const nextName=el('strong','',tr(next.title));
   globalThis.typeEditor?.bind(nextName,next,'title');
   b.append(nextName);if(!url)b.onclick=()=>openProject(next);detail.append(b)
 }
 if(!viewer.open)viewer.showModal();
 detail.scrollTop=0;
 if(gallery)detail.onscroll();
 (gallery?detail:$('close')).focus({preventScroll:true})
 if(globalThis.typeEditor){viewer.dataset.editProject=p.id;globalThis.typeEditor.project(p.id)}
}
$('close').onclick=()=>viewer.close();
viewer.onclick=e=>{
 if(e.target===viewer){const r=viewer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close()}};
viewer.onclose=()=>{detail.onscroll=null;detail.replaceChildren();globalThis.typeEditor?.returnHome()};
$('language').onclick=()=>{lang=1-lang;draw()};
draw();

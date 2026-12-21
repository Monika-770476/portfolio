"use strict";
const app=document.getElementById("app"), audio=new Audio();
audio.preload="metadata";
const intentions={
 understand:{label:"被理解",kind:"情绪匹配",desc:"让此刻的情绪有一个可以停留的地方。",symbol:"moon"},
 release:{label:"释放情绪",kind:"情绪宣泄",desc:"不急着改变感受，先给它一点流动的空间。",symbol:"wave"},
 strength:{label:"获得力量",kind:"情绪转变",desc:"为重新出发保留一束微小的光。",symbol:"sun"}};
const catalog={
 relationship:{
  understand:{title:"余温",lyric:"有些想念，只需要被听见。",comment:"不是所有告别都要立刻释怀。",reason:"舒缓的琴音和留白，让想念与不舍被温柔地接住。"},
  release:{title:"让它流过",lyric:"让未说完的话，沿着潮水远行。",comment:"原来允许自己难过，也是一种向前。",reason:"渐强的节奏与旋律留出释放积压感受的空间。"},
  strength:{title:"下一站的光",lyric:"路还在，等你慢慢把脚步找回来。",comment:"未来不必现在就有答案，今天先照顾好自己。",reason:"更明亮的和声与节奏，指向新的可能。"}},
 future:{
  understand:{title:"雾中的灯",lyric:"看不清的远方，不妨先走到脚下。",comment:"没有方向的日子，也不代表什么都没有发生。",reason:"轻柔而从容的旋律，为迷茫和不确定感留出空间。"},
  release:{title:"奔向空旷",lyric:"把所有未完成，交给无边的风。",comment:"有时候不必立刻解决问题，先让自己透口气。",reason:"起伏的节奏给紧绷与烦躁一个可以释放的出口。"},
  strength:{title:"天色正在亮",lyric:"从一个小小的开始，走向没有命名的明天。",comment:"不需要看清整条路，眼前这一步就够了。",reason:"开放的和声和上行音型，带来一点重新出发的感觉。"}},
 general:{
  understand:{title:"听见自己",lyric:"世界很吵，愿你听见自己的心。",comment:"有人需要热闹，有人只需要静静坐一会。",reason:"低缓的琴音与持续的和声，为此刻的感受留白。"},
  release:{title:"慢慢松开",lyric:"今天的风，把沉重吹得轻一点。",comment:"那些没有说出口的感受，也有权存在。",reason:"鼓点与有张力的旋律，让情绪有流动的方向。"},
  strength:{title:"微光时刻",lyric:"在普通的日子里，把一束光留给自己。",comment:"愿我们都能在平常的时刻，遇到一点点惊喜。",reason:"温暖明快的音色，提供轻盈向前的情绪体验。"}}
};
const allTracks=Object.entries(catalog).flatMap(([theme,bucket])=>Object.entries(bucket).map(([intent,data])=>({id:theme+"-"+intent,theme,intent,...data,...intentions[intent],src:"audio/"+theme+"-"+intent+".mp3"})));
const byId=Object.fromEntries(allTracks.map(x=>[x.id,x]));
const state={stage:"input",input:"",theme:"general",deck:[],selected:null,playing:null,started:false,request:0};
let saved=[];try{const raw=JSON.parse(localStorage.getItem("igotyou-favorites-v1")||"[]"); if(Array.isArray(raw))saved=raw.filter(id=>byId[id]);}catch{}
const example="最近很想念一个人，但我也想慢慢放下这段关系。";
const icons={play:'<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6 3L16 10L6 17Z"/></svg>',pause:'<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="5" y="3" width="3.6" height="14" rx="1"/><rect x="11.4" y="3" width="3.6" height="14" rx="1"/></svg>',heart:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20.8 4.6c-2.2-2-5.7-1.7-7.7.4l-1.1 1.2-1.1-1.2c-2-2.2-5.5-2.4-7.7-.4s-2.4 5.5-.3 7.7l9.1 9.2 9.1-9.2c2.1-2.2 1.9-5.7-.3-7.7Z"/></svg>'};
const star=(x,y,r=6)=>'<path d="M'+x+' '+(y-r)+' L'+(x+r*.20)+' '+(y-r*.20)+' L'+(x+r)+' '+y+' L'+(x+r*.20)+' '+(y+r*.20)+' L'+x+' '+(y+r)+' L'+(x-r*.20)+' '+(y+r*.20)+' L'+(x-r)+' '+y+' L'+(x-r*.20)+' '+(y-r*.20)+' Z" fill="#dabe88"/>';
function art(symbol,large=false,caption="I GOT YOU"){
 let motif="";
 if(symbol==="moon"){
   motif='<circle cx="100" cy="138" r="58" fill="none" stroke="#9b865f" stroke-width=".8"/><circle cx="100" cy="138" r="47" fill="none" stroke="#a5916d" stroke-width=".8" stroke-dasharray="1 4"/><path d="M110 88A53 53 0 1 0 153 166A53 53 0 0 1 110 88Z" fill="#f7e5b6"/>'+star(135,118,12)+star(68,165,7)+star(152,93,5);
 }else if(symbol==="wave"){
   motif='<circle cx="100" cy="138" r="59" fill="none" stroke="#a08b65" stroke-width=".9"/><circle cx="100" cy="138" r="48" fill="none" stroke="#a08b65" stroke-width=".8" stroke-dasharray="1 4"/>';
   for(let i=0;i<22;i++){let a=5+Math.abs(Math.sin(i*.71))*28+Math.abs(Math.cos(i*.42))*15;motif+='<line x1="'+(49+i*4.8)+'" y1="'+(138-a/2)+'" x2="'+(49+i*4.8)+'" y2="'+(138+a/2)+'" stroke="#eed5a4" stroke-width="1.8" stroke-linecap="round"/>';}motif+=star(100,70,9)+star(100,208,6);
 }else{
   motif='<g fill="none" stroke="#bba16f" stroke-width=".85"><circle cx="100" cy="138" r="48"/><circle cx="100" cy="138" r="63"/><ellipse cx="100" cy="138" rx="68" ry="24" transform="rotate(-32 100 138)"/><ellipse cx="100" cy="138" rx="68" ry="24" transform="rotate(32 100 138)"/></g>'+star(100,138,24)+star(58,87,6)+star(144,189,5);
 }
 return '<svg viewBox="0 0 200 310" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="1" y="1" width="198" height="308" rx="15" fill="#303858" stroke="#d2b77c" stroke-width="1.4"/><rect x="8" y="8" width="184" height="294" rx="11" fill="#252e4d" stroke="#907c60" stroke-width=".8"/><rect x="16" y="16" width="168" height="278" rx="8" fill="none" stroke="#907c60" stroke-opacity=".4" stroke-width=".7"/>'+star(28,25,5)+star(172,285,5)+star(172,25,3)+star(28,285,3)+motif+'<path d="M44 230H156M63 238H137" stroke="#8e7a5e" stroke-width=".8"/><text x="100" y="265" fill="#f2deba" text-anchor="middle" font-family="Georgia,serif" font-size="10.5" letter-spacing="2">'+caption+'</text></svg>';
}
const orbit='<svg class="orbits" viewBox="0 0 500 500" aria-hidden="true"><g fill="none" stroke="#a78f69" stroke-opacity=".52" stroke-width=".7"><circle cx="250" cy="250" r="220"/><circle cx="250" cy="250" r="178"/><circle cx="250" cy="250" r="137"/><ellipse cx="250" cy="250" rx="236" ry="100" transform="rotate(-32 250 250)"/><ellipse cx="250" cy="250" rx="236" ry="100" transform="rotate(32 250 250)"/></g>'+star(72,115,10)+star(437,110,13)+star(419,394,7)+star(103,374,9)+'</svg>';
function waveform(){let s="";for(let i=0;i<46;i++){let height=6+Math.abs(Math.sin(i*.48+2))*22+Math.abs(Math.sin(i*1.53)) *6;s+='<i style="height:'+height.toFixed(1)+'px;--delay:'+(i%7*.09)+'s"></i>';}return s;}
function classify(input){
 const scores={relationship:0,future:0};const groups={relationship:["感情","分手","想念","恋","关系","告别","前任","对方","失恋","喜欢","某人"],future:["未来","工作","失业","考试","学习","学业","毕业","迷茫","压力","方向","实习","焦虑","目标"]};
 for(const [k,terms] of Object.entries(groups))for(const t of terms)if(input.includes(t))scores[k]++;
 if(scores.relationship===0&&scores.future===0)return "general";return scores.relationship>=scores.future?"relationship":"future";
}
function shuffle(xs){let a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function switchStage(stage){state.stage=stage;render();window.scrollTo({top:0,behavior:"instant"});if(document.documentElement.classList.contains("embedded")){requestAnimationFrame(()=>{sendEmbedHeight();parent.postMessage({type:"igotyou-stage"},location.protocol==="file:"?"*":location.origin);});}}
function start(){
 const input=document.getElementById("thought").value.trim();
 if(!input){document.getElementById("thought").focus();return;}
 state.input=input;state.theme=classify(input);state.deck=shuffle(allTracks.filter(x=>x.theme===state.theme));state.selected=null;state.started=false;stopAudio();switchStage("deck");
}
function time(s){if(!Number.isFinite(s))return "0:00";return Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");}
function stopAudio(){state.request++;audio.pause();audio.removeAttribute("src");audio.load();state.playing=null;}
async function play(id){
 const req=++state.request;
 if(audio.dataset.track===id&&state.playing===id&&!audio.paused){audio.pause();state.playing=null;refreshPlay();return;}
 if(audio.dataset.track!==id||!audio.getAttribute("src")){audio.pause();audio.src=byId[id].src;audio.dataset.track=id;}
 if(audio.ended)audio.currentTime=0;
 state.playing=id;refreshPlay();
 try{await audio.play();if(req!==state.request)return;state.started=true;refreshPlay();}catch(e){if(req!==state.request)return;state.playing=null;const err=document.getElementById("error");if(err)err.textContent="音频未能播放，请再次点击试听。";refreshPlay();}
}
function refreshPlay(){
 const inDeck=state.stage==="deck";
 if(inDeck){
  document.querySelectorAll(".card-choice").forEach(btn=>{
   const id=btn.dataset.id, selected=state.selected===id, playing=state.playing===id&&!audio.paused;
   btn.classList.toggle("selected",selected); btn.setAttribute("aria-pressed",String(selected));
   btn.querySelector(".playcircle").innerHTML=playing?icons.pause:icons.play;
   btn.querySelector(".card-label").textContent=playing?"暂停":selected?"已选择":"试听";
  });
  const next=document.getElementById("reveal");if(next)next.disabled=!state.selected;
  const pl=document.getElementById("playerLabel");if(pl)pl.textContent=state.playing?"正在试听":state.selected?"已选择":"选择一张";
 }else if(state.stage==="result"){
  const b=document.getElementById("resultPlayer");if(b){b.innerHTML=state.playing===state.selected&&!audio.paused?icons.pause:icons.play;b.setAttribute("aria-label",state.playing===state.selected&&!audio.paused?"暂停音乐":"播放音乐");}
 }
 const p=document.getElementById("player");if(p)p.classList.toggle("playing",Boolean(state.playing&&!audio.paused));
 updateTime();
}
function updateTime(){const t=document.getElementById("playerTime");const valid=state.stage==="deck"?state.selected&&audio.dataset.track===state.selected:state.stage==="result"&&state.selected&&audio.dataset.track===state.selected;
 if(t)t.textContent=valid?time(audio.currentTime)+" / "+time(audio.duration):"0:00";
 let frac=valid&&audio.duration>0?audio.currentTime/audio.duration:0;
 document.querySelectorAll("#player .wave i").forEach((x,i)=>x.classList.toggle("active",i/46<frac));
}
audio.addEventListener("timeupdate",updateTime);
audio.addEventListener("loadedmetadata",updateTime);
audio.addEventListener("ended",()=>{state.playing=null;refreshPlay();});
audio.addEventListener("pause",()=>{if(audio.paused)refreshPlay();});
function renderInput(){
 app.innerHTML='<div class="lead"><div class="input-col"><p class="eyebrow">A moment with music</p><h1>有些心事，<br>音乐懂你。</h1><p class="subtitle">不必先弄懂自己此刻的情绪。<br>写下想说的话，听听音乐会带你去哪里。</p><div class="input-area"><label for="thought" class="eyebrow" style="display:block;letter-spacing:.12em">此刻，想告诉音乐些什么？</label><textarea id="thought" maxlength="500" placeholder="也许是一次告别，一点迷茫，或某种说不清的感受……"></textarea><div class="input-meta"><span><span id="count">0</span>/500 · 仅本次体验使用</span><button id="example" class="text-action">试一段示例</button></div><button id="start" class="primary block">寻找我的音乐 <span aria-hidden="true">✦</span></button></div><p class="demo-note">原型采用本地关键词匹配与原创演示曲库，不接入真实音乐平台。</p></div><div class="visual" aria-hidden="true">'+orbit+'<div class="big-card left">'+art("moon")+'</div><div class="big-card right">'+art("wave")+'</div><div class="big-card middle">'+art("sun")+'</div><div class="hero-caption">A SONG FOR WHAT YOU FEEL</div></div></div>';
 const thought=document.getElementById("thought"), btn=document.getElementById("start");
 thought.value=state.input;
 function inputChange(){state.input=thought.value;document.getElementById("count").textContent=thought.value.length;btn.disabled=!thought.value.trim();}
 thought.addEventListener("input",inputChange);inputChange();
 document.getElementById("example").onclick=()=>{thought.value=example;inputChange();thought.focus();};
 btn.onclick=start;
}
function renderDeck(){
 const artOrder=["moon","wave","sun"];
 app.innerHTML='<div class="center"><p class="eyebrow">Listen & choose</p><h1>听一听，选一张。</h1><p class="subtitle">三张牌，三种陪伴的可能。<br>哪一段音乐更吸引你，就让它成为此刻的答案。</p><div class="deck">'+state.deck.map((t,i)=>'<button class="card-choice" data-id="'+t.id+'" aria-label="试听并选择第'+(i+1)+'张音乐牌" aria-pressed="false"><div class="card-face">'+art(artOrder[i])+'<span class="choice-number">'+["I","II","III"][i]+'</span></div><span class="card-state"><span class="playcircle">'+icons.play+'</span><span class="card-label">试听</span></span></button>').join("")+'</div><div id="player" class="player"><span class="player-label" id="playerLabel">选择一张</span><div class="wave" aria-hidden="true">'+waveform()+'</div><span class="player-time" id="playerTime">0:00</span></div><div class="controls"><button id="backInput" class="back">修改心事</button><button id="reveal" class="primary">翻开选中的音乐牌 <span aria-hidden="true">✦</span></button></div><div id="error" role="status"></div></div>';
 app.querySelectorAll(".card-choice").forEach(btn=>btn.onclick=()=>{state.selected=btn.dataset.id;play(btn.dataset.id);refreshPlay();});
 document.getElementById("backInput").onclick=()=>{stopAudio();switchStage("input");};
 document.getElementById("reveal").onclick=()=>{if(!state.selected)return;audio.pause();state.playing=null;switchStage("result");};
 refreshPlay();
}
function renderResult(){
 const t=byId[state.selected];if(!t){switchStage("input");return;}
 app.innerHTML='<div class="result-layout"><div class="revealed-art">'+art(t.symbol,true,"I GOT YOU")+'</div><div class="result-details"><p class="eyebrow">此刻的音乐相遇</p><p class="result-intent">✦ '+t.label+' · '+t.kind+'</p><h1 class="result-name">'+t.title+'</h1><p class="result-description">'+t.reason+'</p><div id="player" class="mini-player"><button class="playcircle" id="resultPlayer" aria-label="播放音乐">'+icons.play+'</button><div class="wave" aria-hidden="true">'+waveform()+'</div><span class="player-time" id="playerTime">0:00</span></div><div class="quote-box"><p class="quote-label">示例歌词 · 非音频原词</p><p class="quote">“'+t.lyric+'”</p></div><div class="quote-box"><p class="quote-label">示例评论 · 虚构内容</p><p class="quote">“'+t.comment+'”</p></div><div class="result-actions"><button id="save" class="primary">'+icons.heart+' <span>'+ (saved.includes(t.id)?"已收藏":"收藏这次相遇")+'</span></button><button id="backDeck" class="back">再听其他牌</button><button id="restart" class="back">重新寻找</button></div><div id="error" role="status"></div></div></div>';
 document.getElementById("resultPlayer").onclick=()=>play(t.id);
 document.getElementById("save").onclick=()=>{if(saved.includes(t.id))saved=saved.filter(x=>x!==t.id);else saved.push(t.id);persist();document.querySelector("#save span").textContent=saved.includes(t.id)?"已收藏":"收藏这次相遇";};
 document.getElementById("backDeck").onclick=()=>{audio.pause();state.playing=null;switchStage("deck");};
 document.getElementById("restart").onclick=reset;
 refreshPlay();
}
function render(){if(state.stage==="input")renderInput();else if(state.stage==="deck")renderDeck();else renderResult();}
function reset(){stopAudio();state.input="";state.selected=null;state.deck=[];state.started=false;switchStage("input");}
function persist(){try{localStorage.setItem("igotyou-favorites-v1",JSON.stringify(saved));}catch{}document.getElementById("favorites").textContent="我的收藏"+(saved.length?" · "+saved.length:"");}
function showSaved(){
 const list=document.getElementById("savedList");list.innerHTML=saved.length?saved.map(id=>{const t=byId[id];return '<div class="saved-row"><div><strong>'+t.title+'</strong><p>'+t.label+' · 原创演示音乐</p></div><button class="quiet remove" data-id="'+id+'">移除</button></div>';}).join(""):'<p style="color:var(--muted);line-height:1.7">还没有收藏。遇到喜欢的音乐后，可以把这次相遇留下来。</p>';
 list.querySelectorAll(".remove").forEach(b=>b.onclick=()=>{saved=saved.filter(id=>id!==b.dataset.id);persist();showSaved();if(state.stage==="result")document.querySelector("#save span").textContent=saved.includes(state.selected)?"已收藏":"收藏这次相遇";});
 const d=document.getElementById("savedDialog");if(!d.open)d.showModal();
}
document.getElementById("favorites").onclick=showSaved;
document.getElementById("closeDialog").onclick=()=>document.getElementById("savedDialog").close();
document.getElementById("home").onclick=reset;
persist();render();

// Keep the portfolio's scroll container in control; avoid a nested scrolling area.
function sendEmbedHeight(){if(document.documentElement.classList.contains("embedded")&&parent!==window){const height=Math.ceil(document.body.getBoundingClientRect().height)+2;parent.postMessage({type:"igotyou-resize",height},location.protocol==="file:"?"*":location.origin);}}
if(document.documentElement.classList.contains("embedded")){
 new ResizeObserver(sendEmbedHeight).observe(document.body);
 window.addEventListener("load",sendEmbedHeight);
 requestAnimationFrame(sendEmbedHeight);
}

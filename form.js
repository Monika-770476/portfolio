(()=>{
 const canvas=document.querySelector('#hero'), g=canvas.getContext('2d');
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const {cos,sin,PI}=Math, tau=2*PI;
 let clock=0, start=0, next=0, visible=true, angle=0,target=0;
 const rings=186,points=238;
 const table=Array.from({length:rings},(_,j)=>[cos(tau*j/rings),sin(tau*j/rings)]);
 function render(){
   const w=canvas.width,h=canvas.height,s=Math.min(w/3.42,h/2.64);
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
   g.setTransform(s,0,0,s,w*.5,h*.5);
   g.rotate(-.255+.07*sin(clock*.6)+angle*.13);
   const lines=[];
   for(let i=0;i<=points;i++){
     const u=tau*i/points, v=2*u+clock, a=3*u-clock*.45, r=1+.11*sin(a)+.09*cos(v);
     const z=.40*sin(v+.4)+.10*cos(a), t=.38+.1*cos(a+.45)+.049*sin(v), cx=cos(u),sy=sin(u);
     lines.push([cx,sy,r,z,t,.44*cos(v+.4),.72+angle*.15+.085*sin(clock*.4)]);
   }
   g.lineWidth=.0034;
   for(let j=0;j<rings;j++){
     const [ca,sa]=table[j];g.beginPath();
     for(let i=0;i<=points;i++){
       const [cx,sy,r,z,t,d,k]=lines[i],rad=r+t*ca, side=sa*t*d;
       const x=cx*rad+sy*side, y=sy*rad-cx*side;
       g.lineTo(x*1.035,y*k+(z+sa*t)*.68);
     }
     g.closePath();g.strokeStyle='rgba(19,58,255,'+(.44+sa*.2)+')';g.stroke();
   }
 }
 function animate(t){
   if(reducedMotion.matches||!visible)return;
   next=requestAnimationFrame(animate);if(t-start<40)return;
   clock+=Math.min(60,t-start)*.00048;start=t;angle+=(target-angle)*.09;render();
 }
 function sync(){
   cancelAnimationFrame(next);
   if(!reducedMotion.matches&&visible) next=requestAnimationFrame(animate);
 }
 reducedMotion.addEventListener('change',sync);
 canvas.onpointermove=e=>{target=e.offsetX/canvas.clientWidth*2-1};
 canvas.onpointerleave=()=>target=0;
 new ResizeObserver(()=>{
   const ratio=Math.min(2.5,Math.max(1.75,devicePixelRatio));
   canvas.width=canvas.clientWidth*ratio;canvas.height=canvas.clientHeight*ratio;render()
 }).observe(canvas);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
 sync()
})();

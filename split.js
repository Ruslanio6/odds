const dropCap=64,maxFusions=3
const collapseMs=710
const chainLead=420,chainIntervals=[2000,1500,1000,1000]
const unitLabel=cents=>(cents%1?'≈':'')+(cents/100).toFixed(2).replace('.',',')+'×'
let splitScene,splitRisk=1
const splitRates=[2,3,5].map(unit=>({unit}))
const chainRanges=[[2,5],[3,8],[5,12]]
// Continuation value per ball, measured in balls. At a new record the
// growth premium falls. Match the value and slope of ordinary play at 64.
function growthFactor(unit,peak){
 if(peak>=dropCap)return 1
 const start=96/unit,room=dropCap-start,logCap=Math.log(dropCap)
 const power=(dropCap-1)*(1/room-.4/(dropCap*logCap))/.6
 const curve=.4*Math.log(peak)/logCap+.6*((peak-1)/(dropCap-1))**power
 return (start+room*curve)/peak
}
function splitOdds(s){
 const n=s.drops.length,k=s.chain.size
 const win=Math.min(dropCap,n+k),loss=n-k
 const current=growthFactor(s.unit,s.peak)
 const next=growthFactor(s.unit,Math.max(s.peak,win))
 return k*current/(win*next-loss*current)
}
function splitInterval(s){
 const progress=dropEase((s.drops.length-1)/(dropCap-1))
 return s.level?chainIntervals[s.level]*(1.12-.24*progress):3000-1000*progress
}
function dropBody(x,y,r,vx=0,vy=0){
 return {x,y,r,vx,vy,at:Infinity,size:.87+Math.random()*.26,seed:Math.random()*6.28,angle:Math.atan2(vy,vx),born:-Infinity}
}
function dropCount(n){
 return n+' '+(n%100>=11&&n%100<=14?'шариков':n%10===1?'шарик':n%10>=2&&n%10<=4?'шарика':'шариков')
}
function splitTools(options){
 return options('Риск','splitRisk',[[0,'Низкий'],[1,'Средний'],[2,'Высокий']],splitRisk)+`
 <div id="splitSkills" hidden>
  <div class="choice"><span class="chip" id="splitCharges" role="img"><i class="charge"></i><i class="charge"></i></span></div>
  <div class="choice"><button class="chip" id="earlyFuse" aria-describedby="fusionPreview">Синтез</button><span id="fusionPreview" role="tooltip"></span></div>
  <div class="choice"><button class="chip" id="massSplit">Массовое деление</button></div>
 </div><div class="history" id="orbitPast" aria-label="История Split"></div>`
}
function fusionPreview(n){
 const base=dropCount(Math.floor(n/8)),chance=String((n%8)*12.5).replace('.',',')
 return n%8?base+' + ещё один с шансом '+chance+'%':base+' без остатка'
}
function splitSkills(s){
 const row=$('#splitSkills'),hot=s.phase==='running',n=s.drops.length
 const reveal=hot&&row.hidden
 row.hidden=!hot
 extra.firstElementChild.hidden=hot
 if(!hot)return
 const dots=$('#splitCharges'),fusion=$('#earlyFuse'),mass=$('#massSplit')
 dots.setAttribute('aria-label','Общие заряды: '+s.energy+' из 2')
 Array.from(dots.children).forEach((dot,i)=>dot.classList.toggle('spent',i>=s.energy))
 mass.disabled=!s.energy||!!s.manual||!!s.mass
 fusion.disabled=mass.disabled||n<=8||s.level>=maxFusions
 $('#fusionPreview').textContent=s.level>=maxFusions?'Все синтезы использованы':n<=8?'Нужно больше 8 шариков':fusionPreview(n)
 mass.title='Все исчезнут или останется '+Math.min(n*2,dropCap)+' шариков'
 if(reveal)row.querySelectorAll('.choice').forEach(revealOption)
}
function splitSkill(fuse){
 const s=splitScene
 if(!live||s.phase!=='running'||!s.energy||s.manual||s.mass)return
 if(fuse&&(s.level>=maxFusions||s.drops.length<=8))return
 s.energy--
 const now=performance.now()
 if(!reduced.matches){
  pulse($(fuse?'#earlyFuse':'#massSplit'),.91)
  $('#splitCharges').children[s.energy].animate([{background:'#fff',scale:'1 1.5'},{background:'#343434',scale:'1'}],360)
 }
 if(fuse)startFusion(s,now)
 else{
  s.mass=true;s.chain=new Set(s.drops);s.impact=now+395
  s.fast={at:now,end:s.impact}
  for(const a of s.drops){a.at=s.impact;a.lead=395}
  words($('#status'),'Массовое деление · 0 или '+Math.min(dropCap,2*s.drops.length))
 }
 update()
}
function prepareGather(s,now,fusion){
 s.at=now
 s.skyGather=now
 s.coreSize=10+Math.min(7,Math.sqrt(s.drops.length))
 // One short outward impulse for the group. Keep the initial velocity.
 const strength=(fusion?1:1.14)*(.94+Math.random()*.12)
 for(const a of s.drops){
  const distance=Math.hypot(a.x,a.y)
  const dir=(distance<2?a.seed:Math.atan2(a.y,a.x))+(Math.random()-.5)*.42
  const kick=strength*(13+Math.min(distance,90)*.14)*(.78+Math.random()*.44)
  a.sweep={
   finish:.694+Math.min(.085,distance/1150)+Math.random()*.055,
   dx:Math.cos(dir)*kick,dy:Math.sin(dir)*kick*.84,
   bend:(Math.random()-.5)*.32,
   radius:s.started?a.r:9+4*s.appearance
  }
 }
}
function startFusion(s,now){
 s.chain=null;s.manual=false;s.phase='fusion';prepareGather(s,now,true)
 if(!reduced.matches){
  const ray=s.evolution.querySelector('.current b')
  s.ray=ray.animate([
   {transform:'translateX(0) scaleX(.2)',opacity:0},
   {transform:'translateX(12%) scaleX(.75)',opacity:1,offset:.25},
   {transform:'translateX(135%) scaleX(1)',opacity:1,offset:.72},
   {transform:'translateX(220%) scaleX(.12)',opacity:.95}
  ],{duration:collapseMs,easing:'cubic-bezier(.45,0,.68,1)'})
 }
 const n=s.drops.length
 words($('#status'),'Синтез · '+fusionPreview(n))
}
function changeSplitRisk(value){
 if(live||splitRisk===value)return
 const s=splitScene
 splitRisk=value
 if(s.phase!=='idle'){
  const previous=Array.from(s.evolution.querySelectorAll('li span'),el=>el.dataset.price)
  splitGame()
  splitScene.appearance=reduced.matches?value:s.appearance
  if(!reduced.matches){
   splitScene.evolution.querySelectorAll('li span').forEach((label,i)=>splitPrice(label,previous[i],null))
   renderEvolution(splitScene,true)
  }
  return
 }
 s.unit=splitRates[value].unit
 s.x=s.unit/100
 stepScore(s.x)
 words($('#status'),'1 шарик по '+unitLabel(s.unit))
 renderEvolution(s,true)
 if(reduced.matches){
  s.appearance=value
  dropPaint(s,performance.now())
 }
}
function splitPrice(label,value,delay){
 if(label.dataset.price===value)return
 const old=label.lastElementChild
 const fresh=document.createElement('em')
 fresh.textContent=value
 label.dataset.price=value
 if(!old||delay===null||reduced.matches){label.replaceChildren(fresh);return}
 label.replaceChildren(old,fresh)
 rollDigit(old,fresh,310,delay)
}
function splitEvolution(s){
 const row=document.createElement('section')
 row.className='splitEvolution'
 row.setAttribute('aria-label','Поколения и стоимость одного шарика')
 row.innerHTML='<ol>'+Array.from({length:maxFusions+1},(_,i)=>
  '<li style="--size:'+(5+i*2)+'px"><i></i><b></b><span></span></li>').join('')+'</ol>'
 stage.append(row)
 s.evolution=row
 renderEvolution(s)
}
function renderEvolution(s,stagger=false){
 const row=s.evolution
 const count=s.finalCount??s.drops.length
 const fusion=s.phase==='fusion'
 const nodes=row.lastElementChild.children
 for(let i=0;i<nodes.length;i++){
  const node=nodes[i]
  const value=splitRates[splitRisk].unit*8**i
  const active=i===s.level
  node.classList.toggle('past',i<s.level)
  node.classList.toggle('current',active)
  node.style.setProperty('--progress',i<s.level?1:active?(fusion?1:count/dropCap):0)
  node.setAttribute('aria-current',active?'step':'false')
  splitPrice(node.lastElementChild,unitLabel(value),stagger?i*85:null)
  node.title='Поколение '+(i+1)+' · за один шарик '+unitLabel(value)
  node.setAttribute('aria-label',node.title)
  if(active&&s.shownLevel!==undefined&&s.shownLevel!==i&&!reduced.matches){
   node.firstElementChild.animate([
    {transform:'scale(.9)'},{transform:'scale(1.65)',filter:'drop-shadow(0 0 5px white)',offset:.27},
    {transform:'scale(1)',filter:'drop-shadow(0 0 0 transparent)'}
   ],{duration:520,easing:'ease-out'})
   pulse(node.lastElementChild,.88)
  }
 }
 s.shownLevel=s.level
}
function splitGame(){
 const prior=splitScene?.phase==='done'&&splitScene.canvas.isConnected?splitScene:null
 if(!prior)stage.innerHTML='<canvas aria-label="Деление шариков" style="width:100%;height:100%;min-width:0;min-height:0"></canvas><div class="score"><strong id="result"></strong><div id="status"></div></div>'
 const canvas=stage.querySelector('canvas')
 if(!prior){canvas.width=896;canvas.height=808}
 const c=canvas.getContext('2d')
 const {unit}=splitRates[splitRisk]
 const s=splitScene={canvas,c,appearance:splitRisk,drops:[dropBody(0,0,12)],phase:'idle',energy:2,unit,level:0,peak:1,started:false,fx:[],x:unit/100,last:performance.now()}
 s.appearAt=s.last
 if(prior){
  s.evolution=prior.evolution
  s.restBar=prior.restBar
  s.release=prior.release
  s.skyGather=prior.skyGather
  s.skyWaves=prior.skyWaves
  s.fx=prior.fx
  for(const f of s.fx)f.hit=true
  renderEvolution(s)
  if(!reduced.matches){
   motion($('#result'),[{opacity:.25,transform:'scale(.91)',filter:'blur(3px)'},{opacity:1,transform:'none',filter:'none'}],380)
   Array.from(s.evolution.querySelectorAll('li')).reverse().forEach((node,i)=>{
    motion(node,[{opacity:.45,transform:'translateY(3px)'},{opacity:1,transform:'none'}],290,i*46)
   })
  }
 }else splitEvolution(s)
 $('#earlyFuse').onclick=()=>splitSkill(true)
 $('#massSplit').onclick=()=>splitSkill(false)
 if(!prior)initMultiplier()
 stepScore(s.x)
 words($('#status'),'1 шарик по '+unitLabel(s.unit))
 renderHistory('#orbitPast',8)
 function frame(now){
  if(splitScene!==s||!canvas.isConnected)return
  const dt=Math.max(0,Math.min(.04,(now-s.last)/1000))
  s.last=now
  if(s.phase==='running')dropAdvance(s,now)
  if(s.phase==='fusion'&&(reduced.matches||now-s.at>=collapseMs))dropFuse(s,now)
  if(s.phase==='collect'&&(reduced.matches||now-s.at>=collapseMs)){
   s.drops=[]
   dropFinish(s)
  }
  if(s.phase!=='collect'&&s.phase!=='fusion'){
   for(const f of s.fx){
    if(f.hit||now-f.at<112)continue
    f.hit=true
    for(const a of s.drops){
     const dx=a.x-f.x,dy=a.y-f.y,d=Math.hypot(dx,dy)
     if(d<.01||d>65)continue
     const push=94*(1-d/65)**2/d
     a.vx+=dx*push;a.vy+=dy*push
    }
   }
   dropPhysics(s.drops,dt,now,s.level,Math.min(98,canvas.clientHeight*.5-101))
  }
  dropTimer(s,now)
  s.appearance+=(splitRisk-s.appearance)*(1-Math.exp(-dt*10))
  dropPaint(s,now)
  if(!reduced.matches||live)s.frame=requestAnimationFrame(frame)
 }
 s.paint=frame
 s.frame=requestAnimationFrame(frame)
}
function splitUI(invalid){
 const s=splitScene,take=$('#collectFloor')
 renderEvolution(s)
 splitSkills(s)
 const hot=s.phase==='running',fusion=s.phase==='fusion'
 act.parentElement.classList.toggle('deciding',hot||fusion||s.phase==='collect')
 act.disabled=live?(hot?!!s.manual||!!s.mass:true):invalid
 act.textContent=!live?(invalid?'Проверь ставку':s.phase==='done'?'Новый раунд':'Начать'):s.phase==='collect'?(s.auto?'Автозабор':'Собираем…'):fusion?'Синтез…':'Разделить'
 take.disabled=!hot&&!fusion
 if(hot||fusion||s.phase==='collect')take.textContent='Забрать '+money(Math.floor(stake*s.x*100+1e-7)/100)
}
function splitAction(){
 if(act.disabled)return
 if(!live){
  if(splitScene.phase!=='idle')splitGame()
  stake=+bet.value
  changeBank(-stake)
  live=true
  if(reduced.matches){cancelAnimationFrame(splitScene.frame);splitScene.frame=requestAnimationFrame(splitScene.paint)}
 }
 const s=splitScene,now=performance.now()
 if(s.phase==='idle'){
  s.phase='running'
  dropRest(s,now)
 }else if(!s.mass&&!s.manual){
  if(!s.chain)dropChain(s,now)
  // Snapshot the generation. New children wait until the next wave.
  s.manual=new Set(s.drops)
  s.impact=Math.min(s.impact,now+280)
  for(const a of s.chain)a.at=s.impact
  fastTimer(s,now)
 }
 update()
}
function fastTimer(s,now){
 // Accelerate the remaining timeline, including any unfinished refill.
 if(s.impact<s.timerEnd)s.fast={at:now,end:s.impact}
}
function dropRest(s,now,duration=splitInterval(s)-chainLead){
 s.next=now+duration
 s.timerStart=now
 s.timerEnd=s.next+chainLead
 s.fast=null
}
function dropTimer(s,now){
 const visible=s.phase==='running'&&!reduced.matches
 if(!visible){
  if(s.restBar)s.restBar.hidden=true
  return
 }
 if(!s.restBar){
  const bar=document.createElement('div')
  bar.className='splitTimer'
  bar.setAttribute('aria-hidden','true')
  bar.innerHTML='<i></i><b></b>'
  stage.querySelector('.score').append(bar)
  s.restBar=bar
 }
 const bar=s.restBar,end=s.timerEnd
 let clock=now
 if(s.fast){
  const t=Math.min(1,Math.max(0,(now-s.fast.at)/Math.max(1,s.fast.end-s.fast.at)))
  clock+=(end<s.fast.end?t:t*t)*(end-s.fast.end)
 }
 const age=Math.max(0,clock-s.timerStart)
 const refill=Math.min(176,(end-s.timerStart)*.32)
 const fill=1.025*dropEase(age/(refill*.84))-.025*dropEase((age-refill*.84)/(refill*.37))
 const elapsed=Math.max(0,Math.min(1,(age-refill)/Math.max(1,end-s.timerStart-refill)))
 const remaining=1-elapsed*elapsed*(2-elapsed)
 const light=dropEase(age/62)*(1-dropEase((age-62)/245))
 bar.hidden=false
 bar.firstElementChild.style.transform='scaleX('+(fill*remaining)+')'
 bar.firstElementChild.style.opacity=1-.72*elapsed
 bar.lastElementChild.style.transform='translateX('+(-80+260*dropEase(age/290))+'%)'
 bar.lastElementChild.style.opacity=light
}
// Pick a connected path through nearby balls before rolling the shared outcome.
function dropChain(s,now){
 const pool=s.manual?Array.from(s.manual):s.drops.slice()
 const n=s.drops.length
 const [min,max]=chainRanges[splitRisk]
 const group=min+Math.floor(rnd()*(max-min+1))
 const size=Math.min(pool.length,dropCap-n,s.level?group:Math.min(group,Math.ceil(Math.sqrt(n)*1.5)))
 const chain=[]
 let index=Math.floor(rnd()*pool.length)
 while(chain.length<size){
  const [a]=pool.splice(index,1)
  chain.push(a)
  let best=Infinity
  pool.forEach((b,i)=>{
   const d=(a.x-b.x)**2+(a.y-b.y)**2
   if(d<best){best=d;index=i}
  })
 }
 s.chain=new Set(chain)
 s.impact=s.manual?now+180:s.timerEnd
 chain.forEach((a,i)=>{
  a.at=s.impact
  a.lead=(s.impact-now)*(1-.58*i/size)
 })
}
function dropFuse(s,now){
 // Draw at completion, after the window for cashing out the original amount.
 const n=s.drops.length,remainder=n%8
 const count=Math.floor(n/8)+Number(remainder>0&&rnd()<remainder/8)
 splitRelease(s,s.at+collapseMs,'fusion')
 s.level++
 s.peak=dropCap
 s.unit*=8
 s.x=count*s.unit/100
 stepScore(s.x)
 s.phase='running'
 s.drops=Array.from({length:count},(_,i)=>{
  const angle=i*Math.PI*2/count+.18+s.level*.74+(Math.random()-.5)*.24
  const dx=Math.cos(angle),dy=Math.sin(angle)
  const speed=(220+20*s.level)*(.81+.38*Math.random())
  const tangent=42+Math.random()*58
  const a=count===1?dropBody(0,0,6):dropBody(dx*5,dy*5,4,dx*speed-dy*tangent,dy*speed+dx*tangent)
  a.at=Infinity;a.born=now
  return a
 })
 words($('#status'),'Синтез '+s.level+' из '+maxFusions+' · '+dropCount(count)+' по '+unitLabel(s.unit))
 dropRest(s,now,4000)
 if(!reduced.matches)pulse($('#result'),.85)
 update()
}
function dropAdvance(s,now){
 if(!s.chain){
  if(now>=s.next)dropChain(s,now)
  return
 }
 if(now<s.impact)return
 const odds=splitOdds(s)
 const divide=rnd()<(testBoost?Math.max(.92,odds):odds)
 if(!reduced.matches){
  const waves=s.skyWaves??=[]
  const strength=(divide?.17:-.36)/s.chain.size**.72
  for(const a of s.chain)waves.push({x:a.x,y:a.y,at:now,strength})
 }
 const next=[]
 let count=s.drops.length
 for(const a of s.drops){
  if(!s.chain.has(a)){next.push(a);continue}
  if(!s.started)a.r=9+4*s.appearance
  if(!divide){
   count--
   if(!reduced.matches)s.fx.push(dropFlash(a,now))
   continue
  }
  if(count===dropCap){a.at=Infinity;next.push(a);continue}
  count++
  const axis=a.angle+Math.PI/2+(Math.random()-.5)*1.5
  const dx=Math.cos(axis),dy=Math.sin(axis),speed=135+Math.random()*65
  for(const k of [-1,1]){
   const b=dropBody(a.x+k*dx*a.r,a.y+k*dy*a.r,a.r,
    a.vx*.5+k*speed*dx,a.vy*.5+k*speed*dy)
   b.angle=axis;b.born=now;b.at=Infinity
   next.push(b)
  }
 }
 s.started=true
 s.drops=next
 if(s.manual){
  for(const a of s.chain)s.manual.delete(a)
  if(!s.manual.size)s.manual=false
 }
 s.chain=null;s.mass=false
 s.peak=Math.max(s.peak,count)
 s.x=count*s.unit/100
 stepScore(s.x)
 if(!count)return dropFinish(s)
 if(count===dropCap){
  if(s.level===maxFusions)return splitTake()
  startFusion(s,now)
 }else{
  if(s.manual){
   dropChain(s,now)
   s.timerStart=now
   s.timerEnd=s.impact
   s.fast=null
  }else dropRest(s,now)
  $('#status').textContent=dropCount(count)+' по '+unitLabel(s.unit)
 }
 update()
}
function splitTake(){
 const s=splitScene
 if(!live||!['running','fusion'].includes(s.phase))return
 s.ray?.cancel()
 s.finalCount=s.drops.length
 s.auto=(s.finalCount===dropCap&&s.level===maxFusions&&s.phase==='running')
 if(s.phase!=='fusion')prepareGather(s,performance.now(),false)
 s.phase='collect'
 words($('#status'),(s.auto?'Автозабор · Максимум':'Забрали')+' · '+money(Math.floor(stake*s.x*100+1e-7)/100))
 update()
}
function dropFinish(s){
 s.phase='done'
 const paid=credit(s.x)
 const outcome=!paid?'Все шарики исчезли':s.auto?'Автозабор · Максимум':'Забрали'
 words($('#status'),outcome+' · '+money(paid))
 splitRelease(s,paid?s.at+collapseMs:performance.now(),paid?'collect':'loss')
 if(!paid)jolt(true)
 if(!reduced.matches)motion($('#result'),[
  {transform:'scale(1)',filter:'none'},
  {transform:'scale(.95)',offset:.18},
  {transform:paid?'scale(1.055)':'scale(1.015)',filter:paid?'drop-shadow(0 0 10px #ffffff60)':'none',offset:.42},
  {transform:'scale(1)',filter:'none'}
 ],540)
 renderHistory('#orbitPast',8)
 $('#label').textContent=''
 live=false;update()
}
function dropPhysics(drops,dt,now,level,limitY=98){
 const n=drops.length,target=level?Math.min(15+level,(56+3*level)/Math.sqrt(n||1)):Math.min(12,48/Math.sqrt(n||1))
 if(reduced.matches){
  drops.forEach((a,i)=>{
   const d=n===1?0:Math.sqrt((i+.5)/n)
   a.x=Math.cos(i*2.4)*146*d;a.y=Math.sin(i*2.4)*(limitY-a.r)*d;a.r=target*a.size
  })
  return
 }
 const steps=Math.ceil(dt*100),h=dt/steps
 for(let tick=0;tick<steps;tick++){
  for(let i=0;i<n;i++){
   const a=drops[i]
   a.r+=(target*a.size-a.r)*(1-Math.exp(-h*6))
   a.vx+=(-a.x*3.8-a.y*2.45+Math.sin(now*.0016+a.seed)*16)*h
   a.vy+=(-a.y*4.6+a.x*2.45+Math.cos(now*.0012+a.seed)*15)*h
   for(let j=0;j<i;j++){
    const b=drops[j],x=a.x-b.x,y=a.y-b.y
    const reach=(a.r+b.r)*(n<5?2:1.52)
    if(x*x+y*y>reach*reach)continue
    const d=Math.hypot(x,y)||.01,rel=(x*(a.vx-b.vx)+y*(a.vy-b.vy))/d
    const impulse=((reach-d)*22+Math.max(0,-rel)*3)*h/d
    a.vx+=x*impulse;a.vy+=y*impulse;b.vx-=x*impulse;b.vy-=y*impulse
    const shift=Math.max(0,(a.r+b.r)*1.02-d)*.44/d
    a.x+=x*shift;a.y+=y*shift;b.x-=x*shift;b.y-=y*shift
   }
  }
  for(const a of drops){
   const drag=Math.exp(-h*1.55)
   a.vx*=drag;a.vy*=drag
   a.x+=a.vx*h;a.y+=a.vy*h
   for(const [key,bound] of [['x',200-a.r],['y',limitY-a.r]]){
    if(Math.abs(a[key])<=bound)continue
    const sign=Math.sign(a[key])
    a[key]=sign*bound
    a['v'+key]=-sign*Math.abs(a['v'+key])*.67
    a.angle=key==='x'?0:Math.PI/2
   }
  }
 }
}
function dropEase(t){
 t=Math.min(1,Math.max(0,t))
 return t*t*(3-2*t)
}
function dropCircle(c,x,y,r){
 c.beginPath()
 c.arc(x,y,r,0,Math.PI*2)
 c.fill()
}
function splitRelease(s,at,kind){
 if(reduced.matches)return
 const amount=(kind==='loss'?10:kind==='fusion'?14:24)+Math.floor(Math.random()*7)
 s.release={at,kind,sparks:Array.from({length:amount},(_,i)=>{
  const angle=(i+Math.random()*.65)*2*Math.PI/amount
  return {x:Math.cos(angle),y:Math.sin(angle),d:42+Math.random()*68,r:.65+Math.random()*1.25,life:450+Math.random()*300,lag:Math.random()*32,bend:(Math.random()-.5)*.42}
 })}
}
function splitLight(c,r,alpha){
 const light=c.createRadialGradient(0,0,0,0,0,r)
 for(let i=0;i<=16;i++){
  const x=i/16
  const weight=Math.exp(-5*x*x)*(1-dropEase((x-.7)/.3))
  light.addColorStop(x,'rgba(255,255,255,'+alpha*weight+')')
 }
 c.fillStyle=light
 dropCircle(c,0,0,r)
 c.fillStyle='#fff'
}
function paintRelease(s,c,now){
 const burst=s.release
 if(!burst)return
 const age=now-burst.at
 if(age>=800){s.release=null;return}
 c.save()
 const loss=burst.kind==='loss'
 if(!loss&&age<210)splitLight(c,23+age*.11,.42*(1-dropEase(age/210)))
 for(const p of burst.sparks){
  const t=(age-p.lag)/p.life
  if(t<=0||t>=1)continue
  const d=loss?p.d*(1-dropEase(t)):3+p.d*(1-(1-t)**4)
  c.globalAlpha=loss?.46*Math.sin(Math.PI*t)**2:.87*dropEase(t/.05)*(1-t)**1.55
  dropCircle(c,(p.x-p.y*t*p.bend)*d,(p.y+p.x*t*p.bend)*d*.82,p.r*(1-.32*t))
 }
 c.restore()
}
// Tangent curves briefly join the two outlines as the remaining gap closes.
function joinCore(c,x,y,r,core){
 const d=Math.hypot(x,y),small=Math.min(r,core)
 if(small<.5||d<=Math.max(r,core)||d>core+r+small*1.25)return
 const contact=dropEase((core+r+small*1.25-d)/(small*1.8))
 const h=small*.84*contact
 const a=Math.sqrt(core*core-h*h),b=Math.sqrt(r*r-h*h)
 const handle=Math.min((d-a-b)*.42,h*.42)
 if(handle<=0)return
 c.save()
 c.rotate(Math.atan2(y,x))
 c.beginPath()
 c.moveTo(a,h)
 c.bezierCurveTo(a+handle*h/core,h-handle*a/core,d-b-handle*h/r,h-handle*b/r,d-b,h)
 c.lineTo(d-b,-h)
 c.bezierCurveTo(d-b-handle*h/r,-h+handle*b/r,a+handle*h/core,-h+handle*a/core,a,-h)
 c.fill()
 c.restore()
}
function paintTransition(s,c,now){
 const progress=Math.max(0,Math.min(1,(now-s.at)/collapseMs))
 const limit=Math.min(105,s.canvas.clientHeight*.5-96)
 let absorbed=0
 const incoming=[]
 c.save()
 for(const a of s.drops){
  const q=a.sweep,u=Math.min(1,progress/q.finish)
  const t=q.finish*collapseMs*.001*u
  // Integrate a damped velocity and a brief pulse, then accelerate inward.
  const coast=-Math.expm1(-3.6*t)/3.6
  const impulse=1-(1+32*t)*Math.exp(-32*t)
  const pull=1-u**3.45
  const angle=q.bend*u*u
  const px=a.x+a.vx*coast+q.dx*impulse
  const py=a.y+a.vy*coast+q.dy*impulse
  const x=(px*Math.cos(angle)-py*Math.sin(angle))*pull
  let y=(px*Math.sin(angle)+py*Math.cos(angle))*pull
  const edge=limit-q.radius
  if(Math.abs(y)>edge)y=Math.sign(y)*(edge+7*Math.tanh((Math.abs(y)-edge)/7))
  // Transfer area as the body approaches the centre, before the outlines overlap.
  const distance=Math.hypot(x,y)
  const fraction=dropEase(1-distance/(s.coreSize+q.radius*1.5))*dropEase((u-.58)/.4)
  absorbed+=fraction
  const r=q.radius*Math.sqrt(1-fraction)
  if(r>.05)incoming.push({x,y,r})
 }
 const mass=Math.sqrt(absorbed/s.drops.length)
 const press=dropEase((progress-.85)/.15)
 const radius=s.coreSize*mass*(1+.12*dropEase((progress-.72)/.13)-1.12*press)
 for(const {x,y,r} of incoming){
  joinCore(c,x,y,r,radius)
  dropCircle(c,x,y,r)
 }
 if(press>0)splitLight(c,23,.42*press)
 if(radius>.02){
  c.fillStyle='#fafafa'
  c.globalAlpha=1-dropEase((progress-.966)/.034)
  dropCircle(c,0,0,radius)
 }
 c.restore()
}
function dropPaint(s,now){
 const {c,canvas}=s
 const starter=!s.started&&s.drops.length===1
 const moving=!reduced.matches&&s.phase==='running'
 const gathering=s.phase==='collect'||s.phase==='fusion'
 c.setTransform(2,0,0,2,0,0)
 c.clearRect(0,0,448,404)
 c.translate(224,202+24*404/(canvas.clientHeight||404))
 c.scale(1,404*canvas.clientWidth/(448*canvas.clientHeight||1))
 c.fillStyle='#fafafa';c.shadowColor='#ffffff35'

 if(gathering)paintTransition(s,c,now)
 else for(const a of s.drops){
  let x=a.x,y=a.y,r=starter?9+4*s.appearance:a.r
  if(starter&&!reduced.matches){
   const ms=Math.max(0,now-s.appearAt)
   if(ms<540){
    const rise=dropEase(ms/270)
    const settle=dropEase((ms-270)/155)
    const size=.05+1.1*rise-.19*settle+.04*dropEase((ms-425)/115)
    r*=size
    const glow=rise*(1-dropEase((ms-240)/300))
    splitLight(c,12+35*rise,.32*glow)
   }
  }
  const charge=moving&&Number.isFinite(a.at)?dropEase(1-(a.at-now)/(a.lead||265)):0
  const phase=now*.098+a.seed
  const shake=charge*Math.min(1.8,r*.19)*(1-dropEase((charge-.85)/.15))
  const swell=charge*(.19+.045*Math.sin(phase))
  const age=reduced.matches?1:Math.min(1,(now-a.born)/220)
  const kick=.16*Math.sin(age*Math.PI)*(1-age)
  const highRisk=dropEase(s.appearance-1)
  if(starter){
   const halo=c.createRadialGradient(x,y,r*.7,x,y,r*(2.1+.55*s.appearance))
   const opacity=.03+.095*s.appearance-.065*highRisk
   for(let i=0;i<12;i++){
    const t=i/12
    const falloff=(1-t)*(1-highRisk*t)
    halo.addColorStop(t,'rgba(255,255,255,'+opacity*falloff+')')
   }
   halo.addColorStop(1,'rgba(255,255,255,0)')
   c.fillStyle=halo
   dropCircle(c,x,y,r*3.3)
   c.fillStyle='#fafafa'
  }
  const cx=x+Math.sin(phase)*shake,cy=y+Math.cos(phase*.81)*shake
  const body=r*(1+swell+kick)
  // Highlight the selected cluster without predicting the draw at impact.
  const light=charge+(1-charge)*(1-age)**3
  if(light>0){
   c.save()
   c.shadowBlur=0
   const reach=body+(7+Math.min(body,12)*.95)*light
   const halo=c.createRadialGradient(cx,cy,body*.94,cx,cy,reach)
   halo.addColorStop(0,'#ffffffdb')
   halo.addColorStop(.19,'#ffffff79')
   halo.addColorStop(.52,'#ffffff29')
   halo.addColorStop(1,'#ffffff00')
   c.globalAlpha=light*(.92+.08*Math.sin(phase*.24))
   c.fillStyle=halo
   dropCircle(c,cx,cy,reach)
   c.restore()
  }
  c.shadowBlur=starter?2+s.appearance*6-5*highRisk:s.level?2+2*s.level:0
  dropCircle(c,cx,cy,body)
 }
 c.shadowBlur=0
 s.fx=s.fx.filter(f=>now-f.at<f.life)
 for(const f of s.fx){
  let overlap=0
  for(const other of s.fx){
   if(other===f)continue
   const distance=Math.hypot(f.x-other.x,f.y-other.y)
   overlap+=dropEase(1-distance/76)*dropEase((now-other.at)/145)*(1-dropEase((now-other.at-190)/(other.life-190)))
  }
  dropBurst(c,f,now-f.at,1/Math.sqrt(1+.6*overlap))
 }
 paintRelease(s,c,now)
}
function dropFlash(a,at){
 // Sample once per impact, independently of the outcome draw.
 const range=(low,high)=>low+(high-low)*Math.random()
 const waveMs=range(455,780)
 const count=8+Math.floor(Math.random()*5)
 const particles=Array.from({length:count},(_,i)=>{
  const angle=a.seed+(i+range(-.32,.32))*Math.PI*2/count
  return {dx:Math.cos(angle),dy:Math.sin(angle),delay:range(0,55),duration:range(330,640),
   distance:range(19,46),radius:range(.85,2.05),alpha:range(.55,.96)}
 })
 return {x:a.x,y:a.y,r:a.r,at,particles,waveMs,
  life:86+Math.max(waveMs,...particles.map(p=>p.delay+p.duration)),
  waveRadius:Math.max(40,a.r*4.4)*range(.73,1.27),
  wavePower:range(.38,.67),width:range(.95,1.65),speed:range(1.6,3.2)}
}
function dropBurst(c,f,ms,gain){
 const r=f.r
 c.save()
 c.translate(f.x,f.y)
 const collapse=dropEase((ms-48)/92)
 const flash=dropEase(ms/120)*(1-dropEase((ms-130)/340))
 const reach=f.waveRadius*.88*(.5+.5*collapse)
 const glow=c.createRadialGradient(0,0,0,0,0,reach)
 glow.addColorStop(0,'#ffffff74')
 glow.addColorStop(.4,'#ffffff38')
 glow.addColorStop(1,'#ffffff00')
 c.globalAlpha=.68*gain*flash;c.fillStyle=glow
 dropCircle(c,0,0,reach)
 c.globalAlpha=1-collapse;c.fillStyle='#fff'
 if(ms<140)dropCircle(c,0,0,r*(1.19+.28*dropEase(ms/48))*(1-collapse))
 if(ms>86){
  const w=Math.min(1,(ms-86)/f.waveMs)
  const spread=1-(1-w)**f.speed
  c.strokeStyle='#fff';c.lineWidth=f.width*(1-.35*w)
  c.globalAlpha=f.wavePower*gain*dropEase(w/.12)*(1-dropEase((w-.12)/.88))**1.6
  c.beginPath();c.arc(0,0,f.waveRadius*(.2+.8*spread),0,Math.PI*2);c.stroke()
  for(const p of f.particles){
   const u=(ms-86-p.delay)/p.duration
   if(u<=0||u>=1)continue
   const d=r*.7+p.distance*(1-(1-u)**3)
   c.globalAlpha=p.alpha*gain*dropEase(u/.09)*(1-dropEase((u-.09)/.91))
   dropCircle(c,d*p.dx,d*p.dy,p.radius*(1-.38*u))
  }
 }
 c.restore()
}

// Keep the shared sky's coordinates intact. Only the projected positions move.
function splitSkyFrame(s,now,dt){
 if(!s?.canvas.isConnected)return null
 const box=s.canvas.getBoundingClientRect(),scale=box.width/448
 if(!scale)return null
 const running=s.phase==='running'
 const density=Math.min(1,s.drops.length/dropCap)
 const ramp=dropEase((density-.125)/.625)
 const heat=running ? .16*density+1.3*density**2+.85*ramp*(1-density) : 0
 s.skyHeat=(s.skyHeat||0)+(heat-(s.skyHeat||0))*(1-Math.exp(-dt*4))
 s.skyTime=(s.skyTime||0)+dt*(.62+2.35*s.skyHeat)
 const age=s.skyGather==null?0:now-s.skyGather
 const u=age/collapseMs
 const rebound=Math.max(0,age-collapseMs)/1000
 const flare=rebound*10*Math.exp(1-rebound*10)
 const push=dropEase(u/.24)*(1-dropEase((u-.24)/.37))
 const pull=dropEase((u-.29)/.55)*(1-dropEase(rebound/.18))
 const waves=s.skyWaves??=[]
 while(waves.length&&now-waves[0].at>820)waves.shift()
 return {cx:box.left+box.width/2,cy:box.top+box.height/2+24,scale,
  time:s.skyTime,heat:s.skyHeat,dt,now,waves,bodies:running?s.drops:[],
  lens:.24*push-.89*pull+.32*flare-.06*dropEase((rebound-.22)/.14)*(1-dropEase((rebound-.36)/.36)),
  flare,twist:.19*pull-.08*flare}
}
function splitStar(f,star,x,y){
 const dx=(x-f.cx)/f.scale,dy=(y-f.cy)/f.scale
 const depth=.48+.48*star.z
 const a=star.phase,t=f.time
 const state=star.splitOffset??={x:0,y:0,vx:0,vy:0}
 if(!(f.now-state.at<100))state.x=state.y=state.vx=state.vy=0
 state.at=f.now
 const drift=depth*(2+22*f.heat)
 const eddy=t*(1.32+.47*star.z)+2*a
 const swirl=.34*Math.min(1,f.heat)
 let tx=drift*(Math.sin(t+a)+.54*Math.cos(.71*t+dy*.021)+swirl*Math.sin(eddy+dy*.013))
 let ty=drift*(Math.cos(.87*t+a)+.54*Math.sin(.68*t-dx*.018)+swirl*Math.cos(.83*eddy-dx*.016))
 let glow=0
 if(Math.abs(dx)<340&&Math.abs(dy)<250){
  let gx=0,gy=0,mass=0
  for(const b of f.bodies){
   const rx=b.x-dx,ry=b.y-dy,d2=rx*rx+ry*ry
   if(d2>14400)continue
   const w=(1-d2/14400)**2
   gx+=(rx-.55*ry)*w;gy+=(ry+.55*rx)*w;mass+=w
  }
  const force=.24*depth/(1+.8*mass)
  tx+=gx*force;ty+=gy*force
  glow=.065*mass/(1+mass)
 }
 for(const w of f.waves){
  const rx=dx-w.x,ry=dy-w.y,d=Math.hypot(rx,ry)
  const local=(f.now-w.at-d*1.28)/230
  if(local<=0||local>=1.8)continue
  const pulse=local*4*Math.exp(1-4*local)*(1-dropEase(local-0.8))
  const hit=w.strength*pulse*Math.exp(-d/115)
  const k=hit*depth*54/Math.max(18,d)
  tx+=rx*k;ty+=ry*k;glow+=Math.abs(hit)*.58
 }
 // A damped spring carries momentum through overlapping reactions.
 const h=f.dt,drag=Math.exp(-15*h)
 state.vx=(state.vx+(tx-state.x)*260*h)*drag
 state.vy=(state.vy+(ty-state.y)*260*h)*drag
 state.x+=state.vx*h;state.y+=state.vy*h
 const weight=Math.exp(-(dx*dx+dy*dy)/185000)
 const lens=f.lens*weight*(.83+.17*depth),turn=f.twist*weight*depth
 state.light=Math.min(.54,glow+weight*f.flare*.56)*depth
 return {x:f.scale*(state.x+dx*lens-dy*turn),y:f.scale*(state.y+dy*lens+dx*turn),light:state.light}
}

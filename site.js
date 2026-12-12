const nav=document.querySelector('#menu'),toggle=document.querySelector('#toggle')
function show(open){nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',open);toggle.textContent=open?'×':'☰'}
toggle.onclick=()=>show(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!toggle.contains(e.target))show(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){show(false);toggle.focus()}})
const vista=document.querySelector('.vista')
if(vista){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const pause=document.createElement('button')
 pause.className='motion circle'
 document.querySelector('.scenes').before(pause)
 const root=document.documentElement
 let stopped=false
 try{stopped=localStorage.getItem('roamulus-pause')==='yes'}catch{}
 const active=()=>!reduce.matches&&!stopped
 const update=()=>{
  root.classList.toggle('still',!active())
  pause.hidden=reduce.matches
  pause.setAttribute('aria-label',stopped?'Play motion':'Pause motion')
  pause.title=pause.getAttribute('aria-label')
  pause.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+(stopped?'<path d="M6 3v18l15-9z"/>':'<rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/>')+'</svg>'
  if(!active()) document.getAnimations().filter(a=>a instanceof Animation && a.id==='roam').forEach(a=>a.cancel())
 }
 pause.onclick=()=>{stopped=!stopped;update();try{localStorage.setItem('roamulus-pause',stopped?'yes':'no')}catch{}}
 reduce.addEventListener('change',update)
 update()
 const animate=(el,frames,duration=650,delay=0)=>{
  if(!active()||!el.animate)return
  return el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.22,.7,.22,1)',id:'roam'})
 }
 const rise=(el,delay=0)=>animate(el,[{opacity:0,translate:'0 22px'},{opacity:1,translate:'0 0'}],780,delay)
 document.querySelectorAll('.copy>*').forEach((el,i)=>rise(el,80*i))
 const scenery=document.querySelector('.landscape'),view=document.querySelector('.view')
 const pins=[...document.querySelectorAll('.pinpoint')]
 const spots=[
 ['At the jetty','A striped awning and a short walk to the water.'],
 ['By the lake','Two chairs facing the mountains across the lake.'],
 ['In the pines','A sheltered corner beneath the trees.']
 ]
 const info=document.querySelector('.pitchinfo'),all=document.querySelector('.allspots'),next=document.querySelector('.nextspot')
 let chosen=-1
 function frameView(){
  const w=view.clientWidth,h=view.clientHeight
  const wide=Math.max(w,h*1.777),sw=Math.min(w*1.5,wide),sh=sw/1.777
  const zoom=chosen<0?1:(w<760?2.1:2.24)
  const x=chosen<0?.51:parseFloat(pins[chosen].style.left)/100
  const y=chosen<0?.56:parseFloat(pins[chosen].style.top)/100+.015
  const cx=chosen<0?.5:(w<961?.5:.45),cy=chosen<0?.5:(w<961?.52:.43)
  const dx=Math.min(0,Math.max(w-sw*zoom,w*cx-sw*zoom*x))
  const dy=Math.min(0,Math.max(h-sh*zoom,h*cy-sh*zoom*y))
  scenery.style.width=sw+'px';scenery.style.height=sh+'px'
  scenery.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')'
 }
 function pick(i){
  if(innerWidth<=960&&scrollY>95)scrollTo({top:72,behavior:active()?"smooth":"instant"})
  chosen=i
  vista.classList.toggle('closeup',i!==-1)
  pins.forEach((p,j)=>{p.setAttribute('aria-pressed',i===j);p.inert=i>=0})
  info.children[0].textContent=i<0?'Alpine lake':spots[i][0]
  info.children[1].textContent=i<0?'Choose a pin to explore the campsite.':spots[i][1]
  next.firstElementChild.textContent=i<0?'Take the tour':i===2?'Return to overview':'Next pitch'
  all.hidden=i<0
  frameView()
  rise(info)
 }
 pins.forEach((pin,i)=>pin.onclick=()=>{pick(i);next.focus({preventScroll:true})})
 next.onclick=()=>pick(chosen<2?chosen+1:-1)
 all.onclick=()=>{pick(-1);next.focus({preventScroll:true})}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&chosen>=0&&!document.querySelector('dialog[open]'))pick(-1)})
 new ResizeObserver(frameView).observe(view)
 frameView()
 requestAnimationFrame(()=>requestAnimationFrame(()=>vista.classList.add('settled')))
 const screenImage=document.querySelector('.demo img'),buttons=document.querySelectorAll('.switch button')
 const descriptions=[screenImage.alt,'Explore showing the coast around Weymouth and nearby facilities.','Bramble the campervan. Water 70%, waste 45%, battery 55%, gas 86%.','Trips showing day three of Normandy and the Loire, plus past trips.']
 const section=document.querySelector('#features'),stage=section.querySelector('.theatre')
 let current=0,raf=0,loaded=false
 function select(i){
  if(i===current)return
  current=i;section.dataset.tab=i
  buttons.forEach((other,j)=>other.setAttribute('aria-pressed',j===i))
  screenImage.src='assets/'+(i+1)+'.webp';screenImage.alt=descriptions[i]
  document.querySelectorAll('.story').forEach((story,j)=>{story.hidden=i!==j;if(i===j)rise(story)})
 }
 function render(){
  raf=0
  const rect=section.getBoundingClientRect(),h=stage.offsetHeight,range=rect.height-h
  const clamp=x=>Math.min(1,Math.max(0,x))
  const p=range>1?clamp(-rect.top/range):0
  if(range>1)select(Math.min(3,Math.floor(p*4)))
  const travel=active()?clamp(rect.top/h):0
  const lean=active()&&range>1?Math.sin(p*8*Math.PI)*.14:0
  section.style.setProperty('--distance',p)
  section.style.setProperty('--approach',travel)
  vista.style.setProperty("--intro",clamp(1-rect.top/vista.offsetHeight))
  document.dispatchEvent(new CustomEvent('tourmove',{detail:{tab:current,travel,lean}}))
  if(rect.top<innerHeight*2&&!loaded){
   loaded=true
   const bundle=document.createElement('script');bundle.src='device.js';document.body.append(bundle)
  }
 }
 function sync(){if(!raf)raf=requestAnimationFrame(render)}
 document.addEventListener('tourready',sync)
 addEventListener('resize',sync)
 addEventListener('scroll',sync,{passive:true})
 new MutationObserver(sync).observe(root,{attributeFilter:['class']})
 buttons.forEach((b,i)=>b.onclick=()=>{
  const rect=section.getBoundingClientRect(),range=rect.height-stage.offsetHeight
  if(range>1)scrollTo({top:scrollY+rect.top+range*(i+.5)/4,behavior:'instant'})
  select(i);render()
 })
 render()
 const reveal=document.querySelector('.breakdown'),parsed=document.querySelector('#parsed')
 reveal.onclick=()=>{
  parsed.hidden=!parsed.hidden
  reveal.setAttribute('aria-expanded',!parsed.hidden)
  reveal.querySelector('span').textContent=parsed.hidden?'＋':'−'
  if(!parsed.hidden)[...parsed.children].forEach((pill,i)=>rise(pill,i*65))
 }
 // Each chapter keeps its controls in place while its scenery changes.
 const landing=document.querySelector('#crossing'), route=landing.querySelector('.routecopy')
 const waypoints=[...landing.querySelectorAll('.waypoints button')]
 const stages=[
  ['01 / 03 · Dorset, England','Ready to sail?','Tell Lupa when your ferry leaves. With Pro, she works your driving days around the crossing.','Open Before you go to check what you’ll need for driving in France.'],
  ['02 / 03 · Along the coast','Time for a stop.','Use Explore to find fresh water, fuel or somewhere to empty the toilet.','No signal? You can still look up campsites and stopovers. With Pro, your saved day sheets and overnight contacts are available offline too.'],
  ['03 / 03 · Normandy, France','Tonight’s stop.','See where you’re staying near Mont-Saint-Michel in Today. Book directly with the campsite, then mark the night as booked in Trips.','Staying longer? Check your remaining Schengen days on Today.']
 ]
 function visit(n){
  const i=(n+3)%3
  landing.dataset.view=i
  waypoints.forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
  Array.from(route.children).forEach((el,k)=>el.textContent=stages[i][k])
  landing.querySelector('.onward').firstChild.nodeValue=i===2?'Start again ':'Next stop '
  rise(route)
 }
 waypoints.forEach((b,i)=>b.onclick=()=>visit(i))
 landing.querySelectorAll('.routebuttons button').forEach((b,i)=>b.onclick=()=>visit(Number(landing.dataset.view)+(i?1:-1)))
 const prices=[['£24.99','per year','7-day free trial on the yearly plan only for eligible new subscribers.'],['£3.99','per month','Billed monthly through Apple. Renews until cancelled. No free trial.'],['£59.99','once','A single payment through Apple. No recurring charge or free trial.']]
 const options=document.querySelectorAll('.billing button')
 options.forEach((b,i)=>b.onclick=()=>{
  options.forEach((other,j)=>other.setAttribute('aria-pressed',i===j))
  const amount=document.querySelector('#quote')
  amount.firstChild.nodeValue=prices[i][0]+' '
  amount.querySelector('small').textContent=prices[i][1]
  document.querySelector('.rates').textContent=prices[i][2]
  rise(amount)
 })
 const views=[['hills','Highland lochs'],['lake','Alpine lake'],['normandy','Mont-Saint-Michel'],['dorset','Jurassic Coast'],['highlands','Scottish Highlands']]
 let viewIndex=0
 const finale=document.querySelector('.finale')
 document.querySelectorAll('.finishbar button').forEach((b,i)=>b.onclick=()=>{
  viewIndex=(viewIndex+(i?1:-1)+views.length)%views.length
  finale.style.backgroundImage='url(assets/'+views[viewIndex][0]+'.webp)'
  document.querySelector('.finishbar span').textContent=views[viewIndex][1]
  animate(finale,[{opacity:.1},{opacity:1}],750)
 })
 const chapters=[...document.querySelectorAll('.outlook')]
 function drift(){
  chapters.forEach(el=>{
   const rect=el.getBoundingClientRect()
   if(rect.top>innerHeight||rect.bottom<0)return
   const phase=(innerHeight-rect.top)/(rect.height+innerHeight)
   el.style.setProperty('--tilt',((phase-.5)*-9).toFixed(2))
   el.style.setProperty('--drift',((phase-.5)*10).toFixed(2)+'%')
  })
 }
 let pending=false
 function tick(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;drift()})}}
 addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);drift()

 const dialog=document.querySelector('dialog'), zoom=dialog.querySelector('img')
 document.querySelector('.enlarge').onclick=()=>{
  zoom.src=screenImage.src;zoom.alt=screenImage.alt;dialog.showModal();dialog.scrollTop=0
  animate(dialog,[{scale:.92,opacity:0},{scale:1,opacity:1}],350)
 }
 document.querySelector('.inspect').onclick=()=>{
  const image=document.querySelector('#lupa .phone img')
  zoom.src=image.src;zoom.alt=image.alt;dialog.showModal();dialog.scrollTop=0
  animate(dialog,[{scale:.92,opacity:0},{scale:1,opacity:1}],350)
 }
 dialog.onclick=e=>{if(e.target!==zoom)dialog.close()}
 document.querySelectorAll('details').forEach(d=>d.ontoggle=()=>{if(d.open)rise(d.querySelector('p'))})
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
   if(!isIntersecting)return
   observer.unobserve(target)
   if(target.matches('.wave')){
    target.querySelectorAll('i').forEach((bar,i)=>{
     const frames=Array.from({length:15},(_,j)=>({transform:'scaleY('+(j===14?1:.23+Math.abs(Math.sin(i*1.7+j*.87))*.97)+')'}))
     animate(bar,frames,3600,i*24)
    })
   }else if(target.matches('.split .phone')){
    animate(target,[{opacity:.2,translate:'0 45px',rotate:'-9deg'},{opacity:1,translate:'0 0',rotate:'0deg'}],1100)
   }else rise(target,Number(target.dataset.delay||0))
  }),{threshold:.09})
  document.querySelectorAll('.split>div,.wave,.notes article,.plans article,.answers>div,.end h2').forEach(el=>{
   if(el.matches('article'))el.dataset.delay=Array.from(el.parentElement.children).indexOf(el)*100
   observer.observe(el)
  })
 }
}

const earlierHelp=document.getElementById('previous-help')
if(earlierHelp){
 function openHelpTopic(){
  const topic=document.getElementById(location.hash.slice(1))
  if(topic&&earlierHelp.contains(topic)){
   earlierHelp.open=true
   topic.scrollIntoView({behavior:'instant'})
  }
 }
 window.addEventListener('hashchange',openHelpTopic)
 openHelpTopic()
}

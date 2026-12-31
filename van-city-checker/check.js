(()=>{
const form=document.querySelector('#van'),answer=document.querySelector('.answer'),find=document.querySelector('#find')
const field=id=>form.elements[id]
const shapes={
  ok:'<circle cx="22" cy="22" r="21" fill="#1c6b3c"/><path d="m12 23 7 7 14-16" fill="none" stroke="#fff" stroke-width="4.500"/>',
  todo:'<circle cx="22" cy="22" r="21" fill="#1d569c"/><path d="M22 10v15M22 30v5" stroke="#fff" stroke-width="5"/>',
  pay:'<rect x="2" y="2" width="40" height="40" rx="8" fill="#805206"/><ellipse cx="22" cy="16" rx="11" ry="5" fill="none" stroke="#fff" stroke-width="3"/><path d="M11 16v11c0 2.800 5 5 11 5s11-2.200 11-5V16M11 21.500c0 2.800 5 5 11 5s11-2.200 11-5" fill="none" stroke="#fff" stroke-width="3"/>',
  no:'<circle cx="22" cy="22" r="21" fill="#a3201a"/><path d="M10 22h24" stroke="#fff" stroke-width="7"/>',
  check:'<path d="M22 3 42 40H2z" fill="#ffd27a" stroke="#17181b" stroke-width="2.500" stroke-linejoin="round"/><text x="22" y="35" text-anchor="middle" font-family="Outfit,sans-serif" font-size="25" font-weight="700" fill="#17181b">?</text>'
}
/* words-fr.js and friends set VanWords. Without it the page is English. */
const W=window.VanWords,names=W?W.names:{ok:'Meets the rule',todo:'Do this first',pay:'You pay to drive in',no:'Not allowed',check:'Check first'}
const note=W?W.notes:{year:'Enter the year as four numbers, such as 2014.',choose:'Choose an answer.',group:'No city in this group matches. Press the group again to see every city.',none:'We do not cover that city yet. Check its official website before you drive in.'}
const fill=(t,a,b)=>t.replace('{a}',a).replace('{b}',b)
function sentence(s){
  if(W.sentences[s])return W.sentences[s]
  let m=s.match(/^(It|How much|Which one)(?: depends) on (.*)\.$/)
  if(m){
    const parts=m[2].split(/, | and /).map(x=>W.parts[x]),last=parts.pop()
    return fill(W.depends[m[1]],parts.length?parts.join(', ')+' '+W.and+' '+last:last)
  }
  if(m=s.match(/^Yours should be (Crit’Air \d)(?: or (Crit’Air \d))?, (?:which|and both) can drive in\.$/))return fill(m[2]?W.crit.both:W.crit.one,m[1],m[2])
  if(m=s.match(/^Your van should get (Crit’Air \d), which is banned\.$/))return fill(W.crit.banned,m[1])
  if(m=s.match(/^Over 3\.5 tonnes, your sticker could be (Crit’Air \d) or (Crit’Air \d)?/))return fill(m[2]?W.crit.either:W.crit.maybe,m[1],m[2])
  if(s==='Your van should get no Crit’Air sticker (too old), which is banned.')return W.crit.old
  return s
}
const say=t=>W?t.replace(/\. (?=[A-Z])/g,'.\n').split('\n').map(sentence).join(' '):t
const sign=s=>`<svg class="sign" viewBox="0 0 44 44" aria-hidden="true">${shapes[s]}</svg>`
let only=''
const cities=[...document.querySelectorAll('.city')]

function filters(){
  const diesel=field('fuel').value==='diesel',electric=field('fuel').value==='electric',year=+field('year').value
  const euro=field('euro').value,low=euro==='?'||!euro?(year>1900?VanRules.lowest(year):6):+euro
  field('euro').closest('.field').hidden=electric
  field('dpf').closest('.field').hidden=!(diesel&&low<=4)
}
form.addEventListener('input',e=>{
  const box=e.target.closest('.field')
  box.querySelector('.error').textContent='';e.target.setAttribute('aria-invalid','false')
  filters()
})
filters()

function problems(){
  let first
  for(const id of ['reg','fuel','year','euro','kind','weight','dpf']){
    const el=field(id),box=el.closest('.field'),error=box.querySelector('.error')
    let text=''
    if(!box.hidden){
      if(id==='year'){const y=+el.value;if(!/^\d{4}$/.test(el.value.trim())||y<1900||y>new Date().getFullYear())text=note.year}
      else if(!el.value)text=note.choose
    }
    error.textContent=text
    el.setAttribute('aria-invalid',text?'true':'false')
    if(text)first=first||el
  }
  if(first)first.focus()
  return !!first
}
form.addEventListener('submit',e=>{
  e.preventDefault()
  if(problems())return
  const van={reg:field('reg').value,fuel:field('fuel').value,year:+field('year').value,euro:field('euro').value,kind:field('kind').value,weight:field('weight').value,dpf:field('dpf').closest('.field').hidden?'':field('dpf').value}
  const count={ok:0,todo:0,pay:0,no:0,check:0}
  for(const city of cities){
    const r=VanRules.verdict(city.dataset.rule,van)
    count[r.s]++;city.dataset.verdict=r.s
    const old=city.querySelector('.result');if(old)old.remove()
    const box=document.createElement('div');box.className='result'
    box.innerHTML=sign(r.s)+'<strong></strong><p></p>'
    box.querySelector('strong').textContent=r.label?(W?W.labels[r.label]:r.label):names[r.s]
    box.querySelector('p').textContent=say(r.text)
    city.lastElementChild.prepend(box)
  }
  document.querySelector('.tally').innerHTML=Object.keys(count).filter(k=>count[k]).map(k=>`<li><button type="button" aria-pressed="false" data-show="${k}">${sign(k)}<span><b>${count[k]}</b> ${names[k]}</span></button></li>`).join('')
  only='';find.value='';list()
  document.querySelector('.guess').hidden=van.euro!=='?'||van.fuel==='electric'
  answer.hidden=false
  const h=answer.querySelector('h2');h.focus({preventScroll:true});answer.scrollIntoView()
})
/* Old results must not sit under new answers. */
form.addEventListener('change',()=>{answer.hidden=true;document.querySelectorAll('.result').forEach(r=>r.remove());only='';list()})
document.querySelector('.tally').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  only=only===b.dataset.show?'':b.dataset.show
  document.querySelectorAll('.tally button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.show===only)))
  list()
})

const plain=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').trim()
find.closest('.find').hidden=false
function list(){
  const q=plain(find.value);let seen=0
  document.querySelectorAll('.nation').forEach(n=>{
    const whole=plain(n.querySelector('h3').textContent).includes(q);let any=false
    n.querySelectorAll('.city').forEach(c=>{const hit=(!only||c.dataset.verdict===only)&&(whole||plain(c.querySelector('h4').textContent+' '+(c.dataset.also||'')).includes(q));c.hidden=!hit;if(hit){any=true;seen++}})
    n.hidden=!any
  })
  const none=document.querySelector('.none')
  none.hidden=seen>0
  none.textContent=only?note.group:note.none
}
find.addEventListener('input',list)
})()

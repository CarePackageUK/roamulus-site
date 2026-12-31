/* The rules behind the van city checker. Every rule was read on an official page on 31 December 2026.
   When you change a rule here, change the sentence and the "last checked" date in index.html too.
   A van is: {reg, fuel: diesel|petrol|gas|electric, euro: 0-6, kind: camper|van|car, heavy, dpf, year}
   Verdicts: ok = meets the rule, todo = meets it but needs a job done first, pay = pay to drive in,
   no = not allowed, check = we cannot be sure. When in doubt a rule must answer check, never ok. */
(function(root){
const R=(s,text,label)=>({s,text,label})
const meets=(v,petrol,diesel)=>v.fuel==='electric'||v.euro>=(v.fuel==='diesel'?diesel:petrol)
const heavy=v=>v.heavy&&v.kind!=='car'
const caz=v=>meets(v,4,6)

/* Great Britain */
const clean='Your van meets the emissions standard, so there is no clean air charge.'
const M1='Look at “Vehicle category” (box J) on your V5C.'
const england=fail=>v=>caz(v)?R('ok',clean):fail(v)
const scotland=v=>caz(v)?R('ok','Your van meets the emissions standard.'):
  R('no','Your van is below the standard, and you cannot pay to go in. The first fine is £60 and it doubles each time you are caught.')

/* France: the Crit’Air sticker number. 6 means too old for a sticker. */
const light=v=>v.fuel==='electric'?0:v.fuel==='gas'?1:v.fuel==='petrol'?(v.euro>=5?1:v.euro===4?2:v.euro>=2?3:6):(v.euro>=5?2:v.euro===4?3:v.euro===3?4:v.euro===2?5:6)
const lorry=v=>v.fuel==='electric'?0:v.fuel==='gas'?1:v.fuel==='petrol'?(v.euro>=6?1:v.euro===5?2:v.euro>=3?3:6):(v.euro>=6?2:v.euro===5?3:v.euro===4?4:v.euro===3?5:6)
const france=(worst,ban)=>v=>{
  const a=light(v),b=heavy(v)?lorry(v):a,name=n=>n===6?'no Crit’Air sticker (too old)':'Crit’Air '+n
  if(a<=worst&&b<=worst)return R('todo','Order your Crit’Air sticker before you go and put it on the windscreen. '+(a===b?'Yours should be '+name(a)+', which can drive in.':'Yours should be '+name(a)+' or '+name(b)+', and both can drive in.'))
  if(a>worst&&b>worst)return R('no','Your van should get '+name(a)+', which is banned. '+ban)
  return R('check','Over 3.5 tonnes, your sticker could be '+name(a)+' or '+name(b)+', and only one of them can drive in. Order the sticker first to find out.')
}

/* Germany */
const sticker='Buy a green sticker before you go and put it on the windscreen. One sticker works in every German zone.'
const germany=v=>{
  if(v.fuel==='electric')return R('todo','Electric vans need a German E-plate, a recognised E-sticker or the green sticker. Get one before you go.')
  if(v.fuel!=='diesel')return v.euro>=1?R('todo',sticker):R('no','Petrol vans from before Euro 1 cannot get the green sticker.')
  if(v.euro>=4)return R('todo',sticker)
  if(v.euro===3&&v.dpf)return R('check','A Euro 3 diesel with a particulate filter may get the green sticker. Ask a sticker office before you travel.')
  return R('no','Your diesel is too old for the green sticker, so it cannot drive in.')
}
const munich=v=>v.fuel==='diesel'&&v.euro<=4?R('no','Diesels up to Euro 4 are banned on the Mittlerer Ring and everywhere inside it, even with a green sticker.'):germany(v)
const stuttgart=v=>v.fuel!=='diesel'||v.euro>=6?germany(v):v.euro===5?
  R('no','Euro 5 diesels are banned in the centre, Bad Cannstatt, Feuerbach and Zuffenhausen. The rest of the city is open with a green sticker.','Not in the centre'):
  R('no','Diesels up to Euro 4 are banned across the whole city.')

/* Belgium */
const local=v=>v.reg==='BE'||v.reg==='NL'
const flanders=v=>{
  if(heavy(v)&&v.fuel!=='electric'&&v.euro<6)return R('check','Vans over 3.5 tonnes can have a different standard. Put your details into the city’s own checker before you go.')
  if(meets(v,2,5))return local(v)?R('ok','Your van meets the standard, and Belgian and Dutch plates do not need to register.'):R('todo','Your van meets the standard, but you must register it. It is free, and the last chance is the day after you drive in.')
  return R('pay','Your van is below the standard. You can buy a day pass, up to 12 days a year.'+(local(v)?'':' You must register it too.'),'Day pass needed')
}
const brussels=v=>{
  if(meets(v,3,6))return local(v)?R('ok','Your van meets the standard, and Belgian and Dutch plates do not need to register.'):R('todo','Your van meets the standard, but you must register it. It is free and lasts five years.')
  if(v.kind==='camper')return R('check',v.reg==='BE'?'Your van is below the standard, but motorhomes registered in Belgium can be exempt. Check that yours is on the list.':'Your van is below the standard, but motorhomes can apply for an exemption. Wait for a yes before you drive in: it can take over two months.')
  if(heavy(v))return R('check','Vans over 3.5 tonnes can have a different standard. Use the city’s own checker before you go.')
  return R('pay','Your van is below the standard. You can buy a day pass, up to 24 days a year.'+(local(v)?'':' You must register it too.'),'Day pass needed')
}

/* Netherlands */
const catN=' If your papers say category N (a goods vehicle), check the zero-emission zone first.'
const dutch=(min,special)=>v=>{
  if(v.fuel==='electric')return R('ok','Electric vans can drive in.')
  if(v.kind==='van')return R('check',(v.fuel==='diesel'&&v.euro<min?'Your diesel is below the standard for the low emission zone, and v':'V')+'ans also have their own zero-emission zone in the centre. Look up your van before you go.')
  if(v.fuel!=='diesel')return R('ok','Only diesels are limited here.'+(v.kind==='camper'?catN:''))
  if(heavy(v)&&v.euro<6)return R('check','Over 3.5 tonnes, the lorry rules may apply to you. Look up your van before you go.')
  if(v.euro>=min)return R('ok',(min?'Your diesel meets the standard.':'There is no low emission zone for cars and motorhomes here.')+(v.kind==='camper'?catN:''))
  if(special&&v.kind==='camper')return R('check',special)
  return R('no','Your diesel is too old for the low emission zone.')
}

/* Denmark */
const denmark=v=>{
  if(v.reg==='NO')return R('todo','Vans registered in Norway must register online before they drive in.')
  if(v.fuel!=='diesel')return R('ok','Only diesels are limited here.')
  if(v.kind==='van'&&v.heavy&&v.euro<6)return R('check','Over 3.5 tonnes, the lorry rules may apply to you. Check before you go.')
  if(v.euro<5&&!v.dpf)return R('no','Diesels need to be Euro 5 or have a particulate filter. The fine is DKK 1,500.')
  const cut=v.kind==='van'?2017:2011
  if(v.reg!=='DK'&&v.year<cut)return R('todo','Your van can drive in, but diesels of this age must register online first, by the day you drive in. It lasts five years.')
  return R('ok','Your diesel meets the standard.')
}

/* Spain */
const barcelona=v=>{
  if(meets(v,3,4))return v.reg==='ES'?R('ok','Your van meets the standard.'):R('todo','Your van meets the standard, but you must register it before you drive in. The fine is €100 if you do not.')
  return R('pay',(v.reg==='ES'?'':'You must register first. ')+'Your van is below the standard, so on weekdays from 7am to 8pm it needs a day permit.','Day permit needed')
}
const madrid=v=>meets(v,3,4)?R('ok','Your van meets the citywide standard. Two areas are stricter: stay out of the Centro district and Plaza Elíptica unless the city has given you permission.','OK outside the centre'):
  v.kind==='car'?R('no','Cars this old are banned across the city unless they belong to residents. The fine is €200.'):
  R('check','Cars this old are banned. Vans have been let in outside the centre for now, but the city does not say which rule a motorhome follows. Ask before you go.')

/* Italy */
const milan=v=>meets(v,4,6)?R('ok','Your van can use Area B, which covers most of the city. Area C in the centre is a separate zone with its own daily charge.','OK outside the centre'):
  R('no','Your van is too old for Area B, which covers most of the city, on weekdays from 7:30am to 7:30pm. Milan lists exceptions for some special vehicles, but does not clearly say motorhomes count.')
const rome=v=>meets(v,3,4)?R('ok','Your van can use the green zone (Fascia Verde). The historic centre is separate: you need a permit whatever you drive.','OK outside the centre'):
  R('no','Your van is too old for the green zone (Fascia Verde), Monday to Saturday, day and night.')
const florence=v=>{
  const fine=R('ok','Your van can use the green zone (Scudo Verde). The old town is separate: you need a permit whatever you drive.','OK outside the centre')
  if(v.fuel==='gas'||meets(v,2,3))return fine
  if(v.fuel==='diesel'&&v.euro===2)return v.kind==='car'?R('no','Euro 2 diesel cars are banned, day and night.'):R('check','Euro 2 diesel cars are banned but motorhomes are not. Check your number plate with the city first.')
  return R('no','Your van is too old for the green zone (Scudo Verde), day and night.')
}

/* Poland */
const krakow=v=>{
  const home=v.reg==='PL'
  if(meets(v,4,6))return home?R('ok','Your van meets the standard.'):R('todo','Your van meets the standard, but every foreign vehicle must be reported online before it first drives in.')
  if(v.kind==='camper')return R('check','Your van is below the standard. Motorhomes registered as special vehicles are exempt, but only once you have reported yours online.')
  return R('pay','Your van is below the standard. You can pay to go in until the end of 2028.'+(home?'':' You must report it online first.'))
}
const warsaw=v=>meets(v,3,5)?R('ok','Your van meets the standard. You do not need a sticker.'):
  v.kind==='camper'?R('check','Your van is below the standard. Special vehicles are exempt, but it is not clear that a motorhome counts. Ask the city before you go.'):
  R('no','Your van is below the standard. Polish rules also look at the year it was built, so check with the city if yours is close.')

const rules={
  bath:england(v=>v.kind==='car'?R('ok','Private cars are not charged, whatever their age.'):heavy(v)?
    R('pay','Your van is below the standard, so the charge is £100 a day. Register a motorhome with the council before you go and it drops to £9.'):v.kind==='van'?
    R('pay','Your van is below the standard, so the charge is £9 a day.'):R('check','Your van is below the standard. If it is category M1 you pay nothing. If it is N1 the charge is £9 a day. '+M1)),
  birmingham:england(()=>R('pay','Your van is below the standard, so you pay a daily charge. This applies to cars, vans and motorhomes.')),
  bradford:england(v=>v.kind==='car'?R('ok','Private cars are not charged, whatever their age.'):v.kind==='van'?
    R('pay','Your van is below the standard, so you pay a daily charge.'):R('check','Your van is below the standard. Motor caravans in category M1 pay nothing. Others may be charged. '+M1)),
  bristol:england(v=>heavy(v)?R('pay','Your van is below the standard. Vehicles over 3.5 tonnes pay £100 a day.'):R('pay','Your van is below the standard, so the charge is £9 a day.')),
  newcastle:england(v=>v.kind==='car'?R('ok','Private cars are not charged, whatever their age.'):
    R('pay',`Your van is below the standard. The charge is ${heavy(v)?'£50':'£12.50'} a day.`+(v.kind==='camper'?' Motorhome owners can apply for an exemption before they go.':''))),
  portsmouth:england(v=>heavy(v)?R(v.kind==='van'?'pay':'check',v.kind==='van'?'Your van is below the standard. Lorries over 3.5 tonnes pay £50 a day.':'Your van is below the standard. Some motorhomes over 3.5 tonnes pay £50 a day. Look yours up before you go.'):R('ok','Private cars, vans and small motorhomes are not charged, whatever their age.')),
  sheffield:england(v=>v.kind==='car'?R('ok','Private cars are not charged, whatever their age.'):v.kind==='van'?
    R('pay','Your van is below the standard, so you pay a daily charge.'):heavy(v)?
    R('pay','Your van is below the standard. The charge is £50 a day, or £10 if you apply to the council before you go.'):
    R('check','Your van is below the standard. Campervans listed as vans are charged. Some with fixed living equipment are not, but you must send the council proof first.')),
  london:v=>v.reg!=='UK'?R('check','Check with Transport for London before you go. '+(caz(v)?'Your van should meet the standard, but you may need to register a foreign plate.':'Your van is below the standard, so expect a daily charge.')):
    caz(v)?R('ok','Your van meets the emissions standard. The Congestion Charge in the centre is separate, and you still pay it.'):heavy(v)?
    R('pay','Your van is below the standard. Over 3.5 tonnes you pay the Low Emission Zone charge, which is much higher than the usual one. Look it up before you go.'):
    R('pay','Your van is below the standard. The charge is £12.50 a day'+(v.fuel==='diesel'&&v.euro<3&&v.kind!=='car'?', and a van this old may pay the Low Emission Zone charge too.':'.')),
  scotland,germany,munich,stuttgart,flanders,brussels,denmark,barcelona,madrid,milan,rome,florence,krakow,warsaw,
  amsterdam:dutch(5),utrecht:dutch(5),arnhem:dutch(5),hague:dutch(4),
  eindhoven:dutch(5,'Your diesel is below the standard that starts on 1 January 2027. Some motorhomes may be exempt, so ask the city first.'),rotterdam:dutch(0),
  paris:france(2,'The ban runs Monday to Friday, 8am to 8pm (every day over 3.5 tonnes). Motorhomes can apply for an exemption before they go.'),
  lyon:france(2,'It covers Lyon and nearby towns inside the ring road.'),
  grenoble:france(2,'The ban runs Monday to Friday, 7am to 7pm.'),
  strasbourg:france(3,'Motorhomes can apply for an exemption before they go.'),
  bordeaux:france(5,'The ban runs day and night.'),
  unknown:()=>R('check','These cities have their own zones and we have not confirmed the rules. Get a Crit’Air sticker and check with the city.')
}

/* Turning answers into vans. If an answer is "not sure" we try every van it could be. */
const lowest=y=>y>=2019?6:y>=2013?5:y>=2008?4:y>=2003?3:y>=1999?2:y>=1995?1:0
const highest=y=>y>=2013?6:y>=2009?5:y>=2003?4:y>=1999?3:y>=1995?2:y>=1991?1:0
function vans(a){
  const euros=a.fuel==='electric'?[6]:a.euro==='?'?Array.from({length:highest(a.year)-lowest(a.year)+1},(_,i)=>lowest(a.year)+i):[+a.euro]
  const kinds=a.kind==='?'?['camper','van','car']:[a.kind],weights=a.weight==='?'?[true,false]:[a.weight==='over']
  const out=[]
  for(const euro of euros)for(const kind of kinds)for(const h of weights)
    for(const dpf of a.fuel!=='diesel'||euro>=5?[true]:a.dpf==='?'||!a.dpf?[false,true]:[a.dpf==='yes'])
      out.push({reg:a.reg,fuel:a.fuel,year:a.year,euro,kind,heavy:h,dpf})
  return out
}
function verdict(id,answers){
  const list=vans(answers),results=list.map(rules[id]),first=results[0]
  if(results.every(r=>r.s===first.s&&r.label===first.label&&r.text===first.text))return first
  const need=[],vary=(key,name)=>{
    const groups={}
    list.forEach((v,i)=>{const rest=JSON.stringify({...v,[key]:0});(groups[rest]=groups[rest]||new Set).add(results[i].s+results[i].text)})
    if(Object.values(groups).some(g=>g.size>1))need.push(name)
  }
  vary('euro','your Euro standard');vary('kind','what your papers call the van');vary('heavy','its weight');vary('dpf','whether it has a particulate filter')
  const names=need.length>1?need.slice(0,-1).join(', ')+' and '+need[need.length-1]:need[0]||'the answers you were not sure about'
  if(results.some(r=>r.s!==first.s||r.label!==first.label)||first.s==='check')return R('check','We cannot tell yet. It depends on '+names+'.')
  return R(first.s,{ok:'Your van meets the rule.',todo:'Your van can drive in, but you need a sticker or a registration first. Which one depends on '+names+'.',
    pay:'There is a charge. How much depends on '+names+'.',no:'Your van is below the standard, whichever way you answer.'}[first.s],first.label)
}
const api={rules,verdict,vans,lowest,highest}
if(typeof module!=='undefined')module.exports=api;else root.VanRules=api
})(this)

const V=require('../../van-city-checker/rules.js'),fs=require('fs'),A=require('assert')
const page=fs.readFileSync(__dirname+'/../../van-city-checker/index.html','utf8')
const used=new Set([...page.matchAll(/data-rule="(\w+)"/g)].map(m=>m[1]))
for(const u of used)A(V.rules[u],u)
for(const r in V.rules)A(used.has(r),'unused '+r)
const kinds=new Set;let n=0
for(const id of used)for(const reg of ['UK','DE','BE','NL','FR','DK','NO','PL','ES','IT','XX'])for(const fuel of['diesel','petrol','gas','electric'])for(const euro of['?',0,1,2,3,4,5,6])for(const kind of['?','camper','van','car'])for(const weight of['?','under','over'])for(const dpf of['?','yes','no',''])for(const year of[1985,1994,2001,2005,2010,2014,2016,2020]){
 const a={reg,fuel,euro:String(euro),kind,weight,dpf,year},r=V.verdict(id,a);n++
 A(['ok','todo','pay','no','check'].includes(r.s)&&r.text&&!/undefined|NaN/.test(r.text),id+JSON.stringify(a))
 const all=V.vans(a).map(V.rules[id])
 if(r.s==='ok'||r.s==='todo')A(all.every(x=>x.s===r.s),'uncertain yes '+id+JSON.stringify(a))
}
const base={reg:'UK',fuel:'diesel',euro:'6',kind:'camper',weight:'under',dpf:'',year:2019}
const t=(id,o,s,re)=>{const r=V.verdict(id,{...base,...o});A.equal(r.s,s,id+JSON.stringify(o)+' '+r.text);if(re)A(re.test(r.text),r.text)}
t('bath',{},'ok');t('bath',{euro:'5'},'check',/£9/);t('bath',{euro:'5',weight:'over'},'pay',/£100/);t('bath',{euro:'5',kind:'car'},'ok');t('bath',{euro:'5',kind:'van'},'pay',/£9/)
t('bristol',{euro:'5'},'pay',/£9/);t('newcastle',{euro:'5'},'pay',/12.50/);t('portsmouth',{euro:'5'},'ok');t('birmingham',{euro:'5'},'pay')
t('london',{euro:'5'},'pay',/12.50/);t('london',{reg:'FR'},'check');t('london',{fuel:'petrol',euro:'4'},'ok')
t('scotland',{euro:'5'},'no');t('scotland',{fuel:'petrol',euro:'3'},'no')
t('flanders',{euro:'5'},'todo');t('flanders',{euro:'5',reg:'NL'},'ok');t('flanders',{euro:'4'},'pay');t('brussels',{euro:'5'},'check');t('brussels',{euro:'5',kind:'van'},'pay')
t('amsterdam',{euro:'5'},'ok');t('amsterdam',{euro:'4'},'no');t('hague',{euro:'4'},'ok');t('eindhoven',{euro:'4'},'check');t('amsterdam',{kind:'van'},'check')
t('germany',{euro:'4',dpf:'no'},'todo');t('germany',{euro:'3',dpf:'no'},'no');t('germany',{euro:'3',dpf:'yes'},'check');t('germany',{fuel:'petrol',euro:'0'},'no')
t('munich',{euro:'4'},'no');t('munich',{euro:'5'},'todo');t('stuttgart',{euro:'5'},'no',/rest of the city/);t('stuttgart',{},'todo')
t('paris',{euro:'5'},'todo',/Air 2/);t('paris',{euro:'4'},'no',/Air 3/);t('paris',{euro:'5',weight:'over'},'check');t('strasbourg',{euro:'4'},'todo');t('strasbourg',{euro:'3'},'no');t('bordeaux',{euro:'2'},'todo');t('bordeaux',{euro:'1'},'no');t('lyon',{fuel:'petrol',euro:'4'},'todo');t('lyon',{fuel:'petrol',euro:'3'},'no')
t('denmark',{year:2010,euro:'5'},'todo');t('denmark',{year:2012,euro:'5'},'ok');t('denmark',{euro:'4',dpf:'no',year:2008},'no');t('denmark',{euro:'4',dpf:'yes',year:2008},'todo');t('denmark',{euro:'4',dpf:'?',year:2008},'check',/filter/)
t('barcelona',{euro:'4'},'todo');t('barcelona',{euro:'3'},'pay');t('madrid',{euro:'3'},'check');t('madrid',{euro:'3',kind:'car'},'no')
t('milan',{euro:'5'},'no');t('rome',{euro:'3'},'no');t('rome',{euro:'4'},'ok',/permit/);t('florence',{euro:'2'},'check');t('florence',{euro:'1'},'no')
t('krakow',{},'todo');t('krakow',{euro:'5'},'check');t('krakow',{euro:'5',kind:'van'},'pay');t('warsaw',{euro:'5'},'ok');t('warsaw',{euro:'4'},'check')
t('paris',{euro:'?',year:2010},'check',/Euro standard/);t('paris',{euro:'?',year:2015},'todo');t('scotland',{euro:'?',year:2016},'check');t('scotland',{euro:'?',year:2008},'no');t('scotland',{euro:'?',year:2020},'ok')
console.log(n,'combinations fine, hand cases fine')
t('strasbourg',{euro:'?',year:2010},'todo');t('bristol',{euro:'5',weight:'?'},'pay',/weight/)

/* Every sentence and label the checker can say must exist in every language. */
const say={},root=__dirname+'/../../',texts=new Set,labels=new Set,numbers=s=>(s.replace(/(\d)[ .,\u00a0](\d{3})\b/g,'$1$2').match(/\d+/g)||[]).sort().join()
for(const id of used)for(const reg of['UK','DE','BE','NL','DK','NO','PL','ES'])for(const fuel of['diesel','petrol','gas','electric'])for(const euro of['?',0,1,2,3,4,5,6])for(const kind of['?','camper','van','car'])for(const weight of['?','under','over'])for(const dpf of['?','yes','no'])for(const year of[1994,2001,2005,2010,2014,2020]){
  const r=V.verdict(id,{reg,fuel,euro:String(euro),kind,weight,dpf,year});texts.add(r.text);if(r.label)labels.add(r.label)
}
const source=fs.readFileSync(root+'van-city-checker/check.js','utf8'),helpers=source.slice(source.indexOf('const fill='),source.indexOf('const cities='))
for(const l of['fr','de','nl','es','it']){
  const window={};new Function('window',fs.readFileSync(root+`van-city-checker/words-${l}.js`,'utf8'))(window)
  const W=window.VanWords,translate=new Function('W',helpers.replace(/const sign=[\s\S]*$/,'')+';return say')(W)
  for(const t of texts){
    const x=translate(t)
    A(!/undefined|\{[ab]\}/.test(x),l+': '+x)
    for(const s of t.replace(/\. (?=[A-Z])/g,'.\n').split('\n'))A(translate(s)!==s,l+' missing: '+s)
    if(!/[ap]m\b|V5C/.test(t))A.equal(numbers(x),numbers(t),l+': '+t+' / '+x)
  }
  for(const b of labels)A(W.labels[b],l+' label '+b)
  const p=fs.readFileSync(root+l+'/van-city-checker/index.html','utf8'),rules=s=>[...s.matchAll(/data-rule="(\w+)"/g)].map(m=>m[1]).join()
  A.equal(rules(p),rules(page),l+' cities differ from English')
  const dates=s=>[...s.matchAll(/datetime="([\d-]+)"/g)].map(m=>m[1]).join()
  A.equal(dates(p),dates(page),l+' checked dates differ from English')
}
console.log(texts.size,'answers translated in 5 languages')

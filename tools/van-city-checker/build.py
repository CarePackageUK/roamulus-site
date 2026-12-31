#!/usr/bin/env python3
"""Builds the French, German, Dutch, Spanish and Italian van city checker from the English page.

The English page (van-city-checker/index.html) and rules.js are the masters. After changing them:
1. add any new English sentence to sentences.json in all five languages
2. python3 tools/van-city-checker/build.py
3. node tools/van-city-checker/test.js
"""
import json,re,html,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[2];HERE=pathlib.Path(__file__).parent
SITE='https://roamulus.com';e=html.escape
sentences=json.loads((HERE/'sentences.json').read_text());ui=json.loads((HERE/'ui.json').read_text())
names=[('en','English'),('fr','Français'),('de','Deutsch'),('nl','Nederlands'),('es','Español'),('it','Italiano')]
path=lambda l:'/van-city-checker/' if l=='en' else f'/{l}/van-city-checker/'
code=lambda l:'en-GB' if l=='en' else l
alternates=''.join(f'<link rel="alternate" hreflang="{code(l)}" href="{SITE}{path(l)}">' for l,_ in names)+f'<link rel="alternate" hreflang="x-default" href="{SITE}{path("en")}">'
def langbar(cur):
  return '<p class="langbar">'+' · '.join(f'<a href="{path(l)}" hreflang="{code(l)}" lang="{code(l)}"'+(' aria-current="page"' if l==cur else '')+f'>{n}</a>' for l,n in names)+'</p>'

# The English page only gets its language links refreshed.
master=ROOT/'van-city-checker/index.html';en=master.read_text()
en=re.sub(r'<link rel="alternate"[^>]*>','',en).replace('<meta property="og:type"',alternates+'<meta property="og:type"',1)
en=re.sub(r'<p class="langbar">.*?</p>','',en)
en=re.sub(r'(<p class="lead">.*?</p>)',lambda m:m[1]+langbar('en'),en,count=1)
master.write_text(en)

updated=re.search(r'"dateModified": "([\d-]+)"',en)[1]
split=lambda t:re.sub(r'\. (?=[A-Z])','.\n',t).split('\n')
def date(iso,u,l):
  y,m,d=map(int,iso.split('-'));day={'fr':'1er' if d==1 else str(d),'de':f'{d}.','it':'1°' if d==1 else str(d)}.get(l,str(d));mon=u['date'][m-1]
  return f'{day} de {mon} de {y}' if l=='es' else f'{day} {mon} {y}'
for l,_ in names[1:]:
  u=ui[l];url=SITE+path(l);js=u['js']
  trips=(ROOT/l/'trips/index.html').read_text()
  header=re.search(r'<a class="skip".*?</header>',trips,re.S)[0]
  header=re.sub(r'<a class="gold".*?</a>','',header,flags=re.S)  # the app is not in the EU App Stores yet
  footer=re.search(r'<footer>.*?</footer>',en,re.S)[0]
  footer=re.sub(r'<a href="/trips/">.*?</a><a href="/van-city-checker/"[^>]*>.*?</a>',f'<a href="/{l}/trips/">{u["nav"][0]}</a><a href="{path(l)}" aria-current="page">{u["nav"][1]}</a>',footer)
  def nation(m):
    def city(c):
      a,name,text,href,iso=c.groups();n=u['cities'].get(html.unescape(name),html.unescape(name))
      also=re.search(r'data-also="([^"]*)"',a);rule=re.search(r'data-rule="(\w+)"',a)[1]
      extra=((also[1]+' ') if also else '')+(name if n!=html.unescape(name) else '')
      body=' '.join(sentences[s][l] for s in split(html.unescape(text)))
      return f'<article class="city" data-rule="{rule}"'+(f' data-also="{extra.strip()}"' if extra.strip() else '')+f'><h4>{e(n)}</h4><div><p>{e(body)}</p><p class="source"><a href="{href}" rel="noopener" aria-label="{e(u["source"])}: {e(n)}">{e(u["source"])}</a><br>{u["checked"]} <time datetime="{iso}">{date(iso,u,l)}</time></p></div></article>'
    name=m[1];cities=[city(c) for c in re.finditer(r'<article class="city"([^>]*)><h4>(.*?)</h4><div><p>(.*?)</p><p class="source"><a href="([^"]*)".*?datetime="([\d-]+)".*?</article>',m[2],re.S)]
    assert len(cities)==m[2].count('<article')
    return f'<section class="nation"><h3>{u["nations"][name]}</h3>\n'+'\n'.join(cities)+'\n</section>'
  book='\n'.join(nation(m) for m in re.finditer(r'<section class="nation"><h3>(.*?)</h3>(.*?)</section>',en,re.S))
  form=re.search(r'<form.*?</form>',en,re.S)[0]
  def field(m):
    id=m[2];lab,hint=u['f'][id];b=m[0]
    b=re.sub(r'(<label[^>]*>).*?(</label>)',lambda x:x[1]+lab+x[2],b);b=re.sub(r'(id="\w+-hint">).*?(</p>)',lambda x:x[1]+hint+x[2],b)
    def opt(o):
      v,t=o.groups()
      if v=='':t=u['form'][4]
      elif v=='?':t=u['form'][5]
      elif id=='reg':t=u['nations'][t]
      elif id=='euro' and v!='0':pass
      else:t=u['o'][v]
      return f'<option value="{v}">{t}</option>'
    return re.sub(r'<option value="(.*?)">(.*?)</option>',opt,b)
  form=re.sub(r'(<div class="field"><label for="(\w+)">.*?</div>)',field,form)
  F=u['form']
  form=re.sub(r'<h2>.*?</h2><p>.*?</p>',f'<h2>{F[0]}</h2><p>{F[1]}</p>',form,count=1)
  form=re.sub(r'(type="submit">).*?<',lambda x:x[1]+F[2]+'<',form);form=re.sub(r'<noscript>.*?</noscript>',f'<noscript><p>{F[3]}</p></noscript>',form)
  ld={"@context":"https://schema.org","@graph":[
   {"@type":"WebApplication","name":u['crumb'],"url":url,"description":u['desc'],"applicationCategory":"TravelApplication","operatingSystem":"Any","inLanguage":l,"isAccessibleForFree":True,"dateModified":updated,"offers":{"@type":"Offer","price":"0","priceCurrency":"GBP"},"publisher":{"@type":"Organization","name":"Roamulus","url":SITE+"/"}},
   {"@type":"FAQPage","inLanguage":l,"mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in u['faq']]},
   {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Roamulus","item":SITE+"/"},{"@type":"ListItem","position":2,"name":u['crumb'],"item":url}]}]}
  A,R=u['answer'],u['rely'];mail='<a href="mailto:hello@roamulus.com?subject=Van%20city%20checker">hello@roamulus.com</a>'
  page=f'''<!doctype html><html lang="{l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{e(u['title'])}</title><meta name="description" content="{e(u['desc'])}"><link rel="canonical" href="{url}">{alternates}<meta property="og:type" content="website"><meta property="og:site_name" content="Roamulus"><meta property="og:url" content="{url}"><meta property="og:title" content="{e(u['h1'])}"><meta property="og:description" content="{e(u['desc'])}"><meta property="og:image" content="{SITE}/assets/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Roamulus"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#141518"><link rel="icon" href="/assets/icon.png"><link rel="apple-touch-icon" href="/assets/icon.png"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/van-city-checker/check.css"><script defer src="/site.js"></script><script defer src="/van-city-checker/rules.js"></script><script defer src="/van-city-checker/words-{l}.js"></script><script defer src="/van-city-checker/check.js"></script><script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script></head><body class="inner legal" style="--cover:url(/assets/normandy.webp)">{header}
<main class="paper pad" id="main"><section class="page-head"><div class="wrap"><h1>{u['h1']}</h1><p class="lead">{u['lead']}</p>{langbar(l)}</div></section>
{form}
<section class="wrap answer" hidden><h2 tabindex="-1">{A[0]}</h2><p>{A[1]}</p><p class="guess" hidden>{A[2]}</p><p class="hint">{A[3]}</p><ul class="tally"></ul></section>
<section class="wrap rulebook"><h2>{u['book'][0]}</h2><div class="find" hidden><label for="find">{u['book'][1]}</label><input id="find" type="search" autocomplete="off"></div><p class="none" role="status" hidden>{js['notes']['none']}</p>
{book}
</section>
<section class="wrap small"><h2>{R[0]}</h2><ul>{''.join(f'<li>{x}</li>' for x in R[1:])}</ul>
{''.join(f'<h2>{q}</h2><p>{a}</p>' for q,a in u['faq'])}
<h2>{u['tell'][0]}</h2><p>{u['tell'][1].replace('{mail}',mail)}</p>
<h2>{u['app'][0]}</h2><p>{u['app'][1]}</p></section>
</main>{footer}</body></html>
'''
  out=ROOT/l/'van-city-checker';out.mkdir(parents=True,exist_ok=True);(out/'index.html').write_text(page)
  words=dict(js,sentences={k:v[l] for k,v in sentences.items()})
  (ROOT/f'van-city-checker/words-{l}.js').write_text('/* Built by tools/van-city-checker/build.py. Change sentences.json or ui.json, not this file. */\nwindow.VanWords='+json.dumps(words,ensure_ascii=False,indent=1)+'\n')
print('Built',', '.join(l for l,_ in names))

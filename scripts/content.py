from pathlib import Path
import re, json, random
from itertools import permutations
R=random.Random(2026)
def read(f):return Path(f).read_text(encoding='utf-8-sig')
def save(f,data):Path('src/'+f+'.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
spec=read('source-data/spec.txt').split('Тақырып \n')[1].split('Тесттің бір')[0]
parts=re.split(r'(?m)^(\d\d) *\n',spec)[1:]
headers=[1,3,17,33,43,48,53]
topics=[]
for num,name in zip(parts[::2],parts[1::2]):
 if int(num)!=len(topics)+1:continue
 if 'Ежелгі кезең' in name:continue
 name=' '.join(name.replace('-\n','-').split())
 topics.append(dict(id=int(num),name=name,section=sum(x<=int(num) for x in headers)))
assert len(topics)==55
save('topics',topics)
books={int(p.stem):len(json.loads(read(p))) for p in Path('source-data').glob('[0-9]*.json')}
def refs(s):
 for block in s.split(';'):
  b,r=block.split(':')
  for pages in r.split(','):
   assert all(0<int(n)<=books[int(b)] for n in pages.split('-'))
 return s
def when(date):
 if date.startswith('XV'):return [1601,1700] if date.startswith('XVII ') else [1701,1800]
 if 'мың' in date:return [-3600,-3400] if 'IV' in date else [-1600,-1400]
 y=[int(n)*(-1 if 'б.з.б.' in date else 1) for n in re.findall(r'\d+',date)]
 return [y[0],y[-1]]
data=[]
for f in ['medieval','early','modern','culture']:
 for line in read('scripts/'+f+'.txt').splitlines():
  if not line:continue
  i,s,a,b,t,p,c,r,n,q=line.split('|')
  i=int(i)
  term,definition=t.split(':')
  name,bio=p.split(':')
  person,_,life=name.partition('~')
  events=[]
  for pair in [a,b]:
   date,event=pair.split(':')
   start,end=when(date)
   events.append(dict(date=date,event=event,start=start,end=end,id=i))
  data.append(dict(id=i,refs=refs(s),events=events,term=term,definition=definition,person=person,life=life,bio=bio,cause=c,result=r,note=n,quiz=q.split(':')))
data.sort(key=lambda d:d['id'])
assert [x['id'] for x in data]==list(range(1,53))
comparisons=read('scripts/compare.txt').splitlines()
assert len(comparisons)==52
for d,row in zip(data,comparisons):
 d['comparison']=row.split('|')
 assert len(d['comparison'])==5
save('lessons',data)
extra=[]
for row in read('scripts/milestones.txt').splitlines():
 i,date,event=row.split('|')
 start,end=when(date)
 extra.append(dict(id=int(i),date=date,event=event,start=start,end=end))
save('milestones',extra)
timeline=sorted([e for d in data for e in d['events']], key=lambda e:e['start'])
def overlaps(e,g):return e['start']<=g['end'] and g['start']<=e['end']
def near(e):
 others=sorted(timeline,key=lambda g:abs(g['start']-e['start']))
 selected=[e]
 for g in others:
  if not any(overlaps(x,g) for x in selected):selected.append(g)
 return selected
questions=[]
def add(kind,level,prompt,options,why,ids=[],context=''):
 assert len(set(options))==len(options)==4,(i,options)
 sources=list(dict.fromkeys([i]+ids))
 questions.append(dict(id=f'{i}-{kind}',topic=i,section=topics[i-1]['section'],level=level,prompt=prompt,options=options,why=why,sources=sources,context=context))
def mixed(v):
 sets=list(permutations(v))
 if '–' in v[0]:
  return [' · '.join(str(j+1)+'–'+pair[-1] for j,pair in enumerate(a)) for a in [sets[0]]+R.sample(sets[1:],3)]
 return [' → '.join(a) for a in [sets[0]]+R.sample(sets[1:],3)]
def explain(es):return '. '.join(e['date']+' — '+e['event'] for e in es)+'.'
for d in data:
 i=d['id']
 others=sorted([x for x in data if x!=d],key=lambda x:abs(x['id']-i)+R.random()*4)
 a,b=d['events']
 note=d['note']
 add('fact','A',d['quiz'][0],d['quiz'][1:],d['quiz'][1]+'. '+d['comparison'][2]+' '+d['comparison'][4]+' '+note)
 for k,e in enumerate([a,b]):
  ns=near(e)
  for field,key,question in [('event','date','Оқиға қай уақытқа жатады?'),('date','event','Осы мерзімге сәйкес оқиғаны табыңыз.')]:
   add(key+str(k),'A',e[field]+('. ' if field=='event' else ' · ')+question+(' Тірек ұғым — '+d['term']+'.' if field=='date' and sum(g['date']==e['date'] for g in timeline)>1 else ''),[x[key] for x in ns[:4]],explain([e])+ ' '+note)
 for field,key,question in [('person','bio','Осы тұлғаға тән қызметті табыңыз.'),('bio','person','Бұл кім?'),('definition','term','Қай ұғым сипатталған?'),('term','definition','Осы ұғымның мағынасын анықтаңыз.'),('cause','result','Мұның салдары қандай болды?'),('result','cause','Осыған не себеп болды?')]:
  add(key,'B' if key in ['bio','cause','result'] else 'A',d[field]+'. '+question,[x[key] for x in [d]+others[:3]],d['cause']+'. '+d['result']+'. '+note if key in ['cause','result'] else d[field]+' — '+d[key]+'. '+note)
 for field,key in [('person','bio'),('term','definition')]:
  xs=[d]+others[:2]
  R.shuffle(xs)
  labels=[x[field] for x in xs]
  order=R.sample(xs,3)
  prompt=('Тұлғаларды қызметімен' if field=='person' else 'Ұғымдарды анықтамасымен')+' сәйкестендіріңіз.\n'+'\n'.join(str(j+1)+'. '+s for j,s in enumerate(labels))+'\n'+'\n'.join('ABC'[j]+'. '+x[key] for j,x in enumerate(order))
  add('link'+field,'C',prompt,mixed([str(j+1)+'–'+'ABC'[order.index(x)] for j,x in enumerate(xs)]),' '.join(x[field]+' — '+x[key]+'.' for x in xs),[x['id'] for x in xs])
 for k,e in enumerate([a,b]):
  ns=near(e)
  group=sorted([e]+R.sample(ns[1:8],3),key=lambda x:x['start'])
  if any(set(x['options'])=={g['event'] for g in group} for x in questions if 'compare'+str(k) in x['id']):group=sorted([e]+R.sample(ns[8:15],3),key=lambda x:x['start'])
  first=group[::-1] if k else group
  add('compare'+str(k),'B',('Ең соңғы' if k else 'Ең ерте')+' оқиғаны анықтаңыз.'+'\n'+ ' · '.join(x['date'] for x in sorted(group,key=lambda x:x['event'])),[x['event'] for x in first],explain(group),[x['id'] for x in group])
  triple=sorted([e]+R.sample(ns[2:10],2),key=lambda x:x['start'])
  choices=R.sample(triple,3)
  add('sequence'+str(k),'C','Оқиғаларды '+('соңғысынан бастап' if k else 'ерте кезеңнен бастап')+' реттеңіз.\n'+'\n'.join(str(j+1)+'. '+x['event'] for j,x in enumerate(choices)),mixed([str(choices.index(x)+1) for x in (triple[::-1] if k else triple)]),explain(triple),[x['id'] for x in triple])
 group=R.sample([a]+R.sample(near(a)[1:8],3),4)
 add('verify','B','Мерзімі дұрыс көрсетілген оқиғаны табыңыз. '+'Берілген мерзімдер — '+', '.join(g['date'] for g in group)+'.',[g['date']+' — '+group[j]['event'] for g,j in zip(group,[0,2,3,1])],explain(group),[x['id'] for x in group])
 # Keep dates visible only as choices in the interval exercise.
 group=sorted(near(b)[:8],key=lambda g:g['start'])
 if group.index(b) in [0,7]:group=sorted(near(a)[:8],key=lambda g:g['start'])
 j=min(6,max(group.index(b) if b in group else group.index(a),1))
 left,mid,right=group[j-1:j+2]
 opts=[mid]+R.sample(group[:j-1]+group[j+2:],3)
 add('interval','C','Қай оқиға мына екі оқиғаның арасында болды?\n'+left['event']+' → ? → '+right['event'],[x['event'] for x in opts],explain([left,mid,right]),[x['id'] for x in opts+[left,right]])
for index,block in enumerate(read('scripts/contexts.txt').strip().split('\n\n')):
 head,*lines=block.splitlines()
 i,title,base,body=head.split('|')
 i=int(i)
 assert len(lines)==5
 for j,line in enumerate(lines):
  prompt,*opts,why=line.split('|')
  add(f'ctx{index}-{j}','AAABC'[j],prompt,opts,why,[int(base)],title+'\n'+body)
save('questions',questions)
print(len(questions),'questions')


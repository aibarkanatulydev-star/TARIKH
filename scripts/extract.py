from pathlib import Path
import pymupdf as pdf, re,json
root=Path('source-data')
root.mkdir(exist_ok=True)
for f in Path().glob('**/*.pdf'):
 if f.parent!=Path('.') and not f.stem.isdigit(): continue
 d=pdf.open(f)
 name=f.stem if f.stem.isdigit() else ('spec' if f.stem.startswith('22') else 'list')
 pages=[p.get_text() for p in d]
 (root/(name+'.json')).write_text(json.dumps(pages,ensure_ascii=False,indent=1),encoding='utf-8')
 if not name.isdigit():
  (root/(name+'.txt')).write_text('\n'.join(pages),encoding='utf-8')
  if name=='spec': d[0].get_pixmap().save(root/'spec.png')
 print(name,len(d),sum(len(p)<80 for p in pages),sum(len(re.findall('[А-я]',p))<50 for p in pages),repr(pages[6 if len(d)>6 else 0][:160]),flush=True)

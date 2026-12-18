import os
os.environ['OMP_THREAD_LIMIT']='1'
from pathlib import Path
import pymupdf as pdf, re, json, multiprocessing as mp
base=Path('source-data')
out=base/'pages'
def page(item):
 f,n=item
 path=out/f.stem/f'{n+1}.txt'
 if path.exists() and path.stat().st_size>500:return
 with pdf.open(f) as d:
  p=d[n]
  clean=p.get_text().split('Все учебники')[0].strip()
  if len(clean)<65:
   images=p.get_image_info()
   if images:
    rect=max([pdf.Rect(x['bbox']) & p.rect for x in images],key=lambda r:r.get_area())
    if rect.get_area()>.5*p.rect.get_area() and not p.rotation:p.set_cropbox(rect)
   clean=p.get_text(textpage=p.get_textpage_ocr(language='kaz',full=True,dpi=190,tessdata=str(base)))
   clean=re.sub('Все учебники[^\\n]*','',clean)
  path.write_text(clean,encoding='utf8')
if __name__=='__main__':
 jobs=[]
 for f in sorted(Path().glob('*/*.pdf'),key=lambda f:['186','317','409','410','1182','1410','250','318','411','818','819'].index(f.stem)):
  (out/f.stem).mkdir(parents=True,exist_ok=True)
  jobs+= [(f,i) for i in range(len(pdf.open(f)))]
 jobs.sort(key=lambda j:j[1]>2)
 with mp.Pool(7) as pool:
  for i,_ in enumerate(pool.imap_unordered(page,jobs)):
   if i%50==0:print(i,len(jobs),flush=True)
 print('Done',flush=True)

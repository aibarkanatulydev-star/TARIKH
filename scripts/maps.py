"""Second pass on six sideways atlas pages identified during visual review."""
from pathlib import Path
import pymupdf as pdf
for book,number in [(186,143),(250,174),(317,117),(317,139),(317,77),(818,37)]:
 with pdf.open(next(Path().glob(f'*/{book}.pdf'))) as doc:
  page=doc[number-1]
  candidates=[]
  for angle in (90,270):
   page.set_rotation(angle)
   tp=page.get_textpage_ocr(language='kaz',full=True,dpi=220,tessdata='source-data')
   candidates.append(page.get_text(textpage=tp))
  text=max(candidates,key=lambda s:sum(c.isalpha() for c in s))
  path=Path('source-data/pages')/str(book)/f'{number}.txt'
  if len(text.strip())>len(path.read_text('utf8').strip()):
   path.write_text(text,encoding='utf8')
  print(book,number,len(text),flush=True)

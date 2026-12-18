from pathlib import Path
import pymupdf, json, tesserocr
from PIL import Image
from pages_state import DIR
# The only catalogue item lacking an English attachment in this snapshot.
p=DIR/'9088cc95-7647-4d0f-9169-db5eaaf06aac.pdf'
with pymupdf.open(p) as doc,tesserocr.PyTessBaseAPI(path=str(DIR),lang='tel+eng',psm=tesserocr.PSM.AUTO) as api:
    result=[]
    for page in doc:
        pix=page.get_pixmap(dpi=210,colorspace=pymupdf.csGRAY)
        api.SetImage(Image.frombytes('L',(pix.width,pix.height),pix.samples))
        api.SetSourceResolution(210)
        text=api.GetUTF8Text()
        result.append(dict(text=text,confidence=api.MeanTextConf()))
        print(page.number+1,len(text),api.MeanTextConf(),text[:55],flush=True)
    p.with_suffix('.ocr.json').write_text(json.dumps(result),encoding='utf8')


# Page images embedded in otherwise searchable English documents
for prefix,n in [('0981f9f8',21),('3ca81bea',4),('c4dda952',21),('38cce0ef',6)]:
    p,=DIR.glob(prefix+'-*.pdf')
    with pymupdf.open(p) as doc,tesserocr.PyTessBaseAPI(path=str(DIR),lang='eng') as api:
        pix=doc[n-1].get_pixmap(dpi=190,colorspace=pymupdf.csGRAY)
        api.SetImage(Image.frombytes('L',(pix.width,pix.height),pix.samples))
        p.with_suffix('.eng.json').write_text(json.dumps({str(n):api.GetUTF8Text()}),encoding='utf8')


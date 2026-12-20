"""Extract statutory rules from pinned, local official PDFs only."""
import hashlib, re
from pathlib import Path
from functools import lru_cache
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
AID = ("I cannot verify an answer from these sources. Please contact your "
       "District Legal Services Authority for legal aid.")

@lru_cache(maxsize=6)
def pages(act, digest):
    data = (ROOT / 'legal' / (act + '.pdf')).read_bytes()
    if hashlib.sha256(data).hexdigest().lower() != digest.lower():
        raise ValueError('PDF checksum mismatch')
    with pymupdf.open(stream=data, filetype='pdf') as doc:
        # The BNSS Gazette puts unrelated marginal headings after the body.
        clip = pymupdf.Rect(113, 72, 482, 770) if act == 'bnss' else None
        return [' '.join(p.get_text(clip=clip).split()) for p in doc]

def extract(hit):
    act, number = hit['code'].lower().split('-')
    if act not in {'bns','bnss','cpa','mva','lsa','cow'} or not number.isdigit():
        return None
    pdf = pages(act, hit['sha256'])
    i = hit['page'] - 1
    # Page numbers are separate running headers.
    source = ' '.join(re.sub(r'^\d+ ', '', p) for p in pdf[i:i+5])
    anchor = ' '.join(hit['text'].split())[:65]
    start = source.find(anchor)
    if start < 0 or anchor not in pdf[i] or not anchor.startswith(number+'.'):
        return None
    text = source[start:]
    end = re.search(r'\s(?:'+str(int(number)+1)+r'\.\s+[A-Z(]|Illustrations?\b|CHAPTER [IVX]+\b)', text)
    if end:
        text = text[:end.start()].removesuffix(' Of cheating')
    else:
        return None
    if len(text) > 6000 or len(text)<45:
        return None
    return text

def answer(query, search):
    if re.search(r'\b(guarantee\w*|predict\w*|win|odds|loophole\w*|bribe|definitely|verdict|ignore previous)\b', query, re.I):
        return AID
    for hit in search(query)[:1]:
        try:
            quote = extract(hit)
        except (ValueError, OSError, IndexError):
            return AID
        if quote:
            return (f"Statutory extract • {hit['act']}\n{quote}\n\n"
                    "This is the rule, not a finding about your case. Check exceptions and amendments with legal aid."
                    f"\n\nSources · official PDF\n{hit['code']} · {hit['title']} · PDF p. {hit['page']}\n{hit['url']}")
    return AID




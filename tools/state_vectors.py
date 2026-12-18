import expand
from expand import ROOT,MODEL,sha
from collections import Counter
import json,re
stop=set("shall other such under government section sub-section this there been with from which where that said specified may rules time state provided person notwithstanding made within more than before being authority prescribed have after andhra pradesh telangana every order".split())
def state_chunks(rows):
    # The entire page goes into the lexical index. Use title and a compact
    # extractive keyphrase representation of each page for the vector index.
    for code,key,num,title,page,body,digest in rows:
        words=re.findall(r'[a-z]{4,}',body.lower())
        terms=Counter(w for w in words if w not in stop)
        prompt=title[:70]+' | '+' '.join(w for w,_ in terms.most_common(24))
        yield code,0,body,prompt,sha((MODEL+prompt).encode())
if __name__=='__main__':
    expand.chunks=state_chunks
    docs,rows=json.loads((ROOT/'state.jsonl').read_text())
    expand.cache(rows)


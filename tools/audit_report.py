"""Create a reproducible summary without treating retrieval as legal correctness."""
from pathlib import Path
import json,statistics,math,csv,collections
out=Path(__file__).resolve().parents[1]/'evaluation'
def read(name):
 raw=[json.loads(line) for line in (out/(name+'.jsonl')).read_text(encoding='utf8').splitlines()]
 ok={(x['id'],x['lang']):x for x in raw if 'error' not in x}
 return list(ok.values()),sum('error' in x for x in raw)
def times(rows):
 vals=sorted(x['seconds'] for x in rows)
 return f"{statistics.median(vals):.2f} / {vals[math.ceil(.95*len(vals))-1]:.2f}" if vals else '-'
def score(rows):
 return f"{sum(x['hits'][:1]==[x['expected']] for x in rows)}/{len(rows)}"
def subset(rows,lang):
 return [x for x in rows if lang=='All' or x['lang']==lang]
def grades(rows):
 return dict(collections.Counter(x.get('grade','pending') for x in rows))
def report():
 groups=['en','te','te-Latn','All']
 result=['# Nyaya Assist multilingual RAG audit','',
 '100 synthetic everyday legal situations across six central legal instruments, with three phrasings each. These do not represent actual clients. English, Telugu and Roman Telugu alternate in the live test. Neither reference IDs nor grading notes are sent to chat. All test requests use guest mode and disable saving.','',
 '## Retrieval only','',
 'First result agrees with the manually chosen primary provision. Another source may also apply. The development set informed changes to subject headings and corpus coverage. Holdout uses separate phrasings written after those changes. Both sets were authored by the same evaluator. The tuned rows include subsequent synonym fixes based on holdout errors. Only retrieval-holdout is a first look at those 30 extra phrasings.','',
 '| Suite | English | Telugu | Roman Telugu | Overall | Median / P95 seconds | Failed attempts |','|---|---:|---:|---:|---:|---:|---:|']
 for name in ['retrieval-before','retrieval-final','retrieval-holdout','retrieval-holdout-tuned','retrieval-tuned']:
  rows,failures=read(name)
  result.append('| '+' | '.join([name]+[score(subset(rows,l)) for l in groups]+[times(rows),str(failures)])+' |')
 rows,failures=read('final')
 for x in rows:x['grade']='pending'
 review=out/'review.psv'
 if review.exists():
  for line in review.read_text(encoding='utf-8-sig').splitlines():
   if not line.strip():continue
   id_,grade,note=line.split('|',2)
   x=next(r for r in rows if r['id']==int(id_))
   assert grade in ['pass','partial','fail','abstain']
   x.update(grade=grade,note=note)
 result+=['','## Full chat before the additional sanction filter','',
 'Pass means the answer addresses the main question without a material unsupported assertion. Partial means a significant qualification, clarity or requested language is missing. Fail includes reversals, fabricated facts and misleading translations. Abstentions do not count as correct. This is a manual technical review against the indexed editions, not an independent legal opinion.','',
 '| Group | First citation | Language tag | Pass | Partial | Fail | Abstain | Pending | Median / P95 seconds |','|---|---:|---:|---:|---:|---:|---:|---:|---:|']
 for lang in groups:
  b=subset(rows,lang)
  g=grades(b)
  result.append('| '+' | '.join([lang,score(b),str(sum(x['lang']==x['detected'] for x in b))]+[str(g.get(k,0)) for k in ['pass','partial','fail','abstain','pending']]+[times(b)])+' |')
 result+=['',f"{len(rows)} unique completed requests. {failures} failed attempts excluded from latency and kept in the raw log. Routes {dict(collections.Counter(x['route'] for x in rows))}.", '','[Review sheet](answers.csv) · [Questions](questions.psv) · [Additional questions](holdout.psv) · [Raw responses](final.jsonl)','']
 with (out/'answers.csv').open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames='id lang q expected hits answer grade note route detected seconds refs'.split(),extrasaction='ignore')
  w.writeheader();w.writerows(rows)
 if (out/'speed-after.json').exists():
  result+=['## Matched speed probe','','Six repeated non-template prompts on the same laptop. Different cache and system load can affect these small samples.','']
  for key in ['original','after']:
   samples=json.loads((out/('speed-'+key+'.json')).read_text(encoding='utf8'))
   assert len(samples)==6
   result.append(f"- {key} median {statistics.median(x['s'] for x in samples):.2f} s. Individual seconds {[x['s'] for x in samples]}. Routes {[x['route'] for x in samples]}.")
 if (out/'preview.jsonl').exists():
  previews,_=read('preview')
  result+=['','## Changes and focused retests','',
   'Removed six topic-specific reply paths. The multilingual subject index ranks provisions using curated vocabulary. It does not provide answer text. Added 17 checksum-verified provisions, bringing the corpus to 13,070 records. Reduced prompt overhead and excluded selected illustrations from the model input. Full text remains available via source links. Shorter context can still miss qualifications.',
   '',f"First-turn [source preview](preview.jsonl) matched {score(previews)} expected sources. API median / P95 was {times(previews)} seconds. One Playwright check saw the preview at 0.89 seconds and completed text at 7.92 seconds. Preview timing is separate from answer generation. The six-prompt latency difference is small, and one after-run response was an abstention. The old probe was interrupted and repeated, with the complete original run retained. Clock jumps caused retries in the long audit.",
   '', 'After the scored run, the language detector matched all 300 input tags in tools/LanguageAudit.java. New output checks reject some numerical sanctions, contradictory Telugu replies and explicit English reversals of exclusions. In [targeted reruns](recheck.jsonl), cases 11, 17 and 29 abstained. Case 43 still failed until the [exclusion check](exclusion.jsonl) caused it to abstain. Case 72 changed to Roman Telugu but its explanation remains unreliable. Four abstentions are not four correct answers. The 100-case score was not recomputed from a selective retest.',
   '', 'Important remaining errors include unsupported conclusions, omissions, reversed meanings and degraded Telugu before transliteration. Do not deploy for unsupervised legal decisions. Prioritize bilingual legal review and an independently written, frozen evaluation set. ID and hash validation, 33 retrieval regressions, the application integration suite and a browser source-preview check passed.']
 result+=['','## Reproduction','','Run tools/audit.py with retrieval-final, retrieval-holdout or final using the project Python environment and database.ps1. Existing successful rows are resumed by ID and language. Archive each output before starting a fresh run and regrade if answers change. Run tools/audit_report.py to refresh this file. Earlier baseline logs are historical. Never use the raw model answers as legal guidance.']
 (out/'AUDIT.md').write_text('\n'.join(result),encoding='utf8')
 print(result[16:21])
if __name__=='__main__':report()

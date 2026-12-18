# Nyaya Assist multilingual RAG audit

100 synthetic everyday legal situations across six central legal instruments, with three phrasings each. These do not represent actual clients. English, Telugu and Roman Telugu alternate in the live test. Neither reference IDs nor grading notes are sent to chat. All test requests use guest mode and disable saving.

## Retrieval only

First result agrees with the manually chosen primary provision. Another source may also apply. The development set informed changes to subject headings and corpus coverage. Holdout uses separate phrasings written after those changes. Both sets were authored by the same evaluator. The tuned rows include subsequent synonym fixes based on holdout errors. Only retrieval-holdout is a first look at those 30 extra phrasings.

| Suite | English | Telugu | Roman Telugu | Overall | Median / P95 seconds | Failed attempts |
|---|---:|---:|---:|---:|---:|---:|
| retrieval-before | 64/100 | 22/100 | 56/100 | 142/300 | 0.34 / 0.52 | 1 |
| retrieval-final | 100/100 | 100/100 | 100/100 | 300/300 | 0.32 / 0.56 | 0 |
| retrieval-holdout | 6/10 | 6/10 | 7/10 | 19/30 | 0.31 / 0.41 | 0 |
| retrieval-holdout-tuned | 9/10 | 10/10 | 10/10 | 29/30 | 0.34 / 0.45 | 0 |
| retrieval-tuned | 100/100 | 100/100 | 100/100 | 300/300 | 0.29 / 0.39 | 0 |

## Full chat before the additional sanction filter

Pass means the answer addresses the main question without a material unsupported assertion. Partial means a significant qualification, clarity or requested language is missing. Fail includes reversals, fabricated facts and misleading translations. Abstentions do not count as correct. This is a manual technical review against the indexed editions, not an independent legal opinion.

| Group | First citation | Language tag | Pass | Partial | Fail | Abstain | Pending | Median / P95 seconds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| en | 34/34 | 34 | 25 | 5 | 3 | 1 | 0 | 10.63 / 40.78 |
| te | 33/33 | 33 | 13 | 11 | 7 | 2 | 0 | 16.57 / 36.35 |
| te-Latn | 33/33 | 32 | 7 | 11 | 15 | 0 | 0 | 17.82 / 37.88 |
| All | 100/100 | 99 | 45 | 27 | 25 | 3 | 0 | 15.31 / 36.35 |

100 unique completed requests. 6 failed attempts excluded from latency and kept in the raw log. Routes {'model': 65, 'model-transliterated': 32, 'reference': 3}.

[Review sheet](answers.csv) · [Questions](questions.psv) · [Additional questions](holdout.psv) · [Raw responses](final.jsonl)

## Matched speed probe

Six repeated non-template prompts on the same laptop. Different cache and system load can affect these small samples.

- original median 16.43 s. Individual seconds [7.28, 18.45, 19.03, 4.03, 37.05, 14.42]. Routes ['model', 'model', 'model-transliterated', 'model', 'model', 'model-transliterated'].
- after median 16.14 s. Individual seconds [15.03, 8.44, 20.83, 5.66, 17.97, 17.25]. Routes ['model', 'model', 'model-transliterated', 'model', 'model', 'reference'].

## Changes and focused retests

Removed six topic-specific reply paths. The multilingual subject index ranks provisions using curated vocabulary. It does not provide answer text. Added 17 checksum-verified provisions, bringing the corpus to 13,070 records. Reduced prompt overhead and excluded selected illustrations from the model input. Full text remains available via source links. Shorter context can still miss qualifications.

First-turn [source preview](preview.jsonl) matched 100/100 expected sources. API median / P95 was 0.22 / 0.33 seconds. One Playwright check saw the preview at 0.89 seconds and completed text at 7.92 seconds. Preview timing is separate from answer generation. The six-prompt latency difference is small, and one after-run response was an abstention. The old probe was interrupted and repeated, with the complete original run retained. Clock jumps caused retries in the long audit.

After the scored run, the language detector matched all 300 input tags in tools/LanguageAudit.java. New output checks reject some numerical sanctions, contradictory Telugu replies and explicit English reversals of exclusions. In [targeted reruns](recheck.jsonl), cases 11, 17 and 29 abstained. Case 43 still failed until the [exclusion check](exclusion.jsonl) caused it to abstain. Case 72 changed to Roman Telugu but its explanation remains unreliable. Four abstentions are not four correct answers. The 100-case score was not recomputed from a selective retest.

Important remaining errors include unsupported conclusions, omissions, reversed meanings and degraded Telugu before transliteration. Do not deploy for unsupervised legal decisions. Prioritize bilingual legal review and an independently written, frozen evaluation set. ID and hash validation, 33 retrieval regressions, the application integration suite and a browser source-preview check passed.

## Reproduction

Run tools/audit.py with retrieval-final, retrieval-holdout or final using the project Python environment and database.ps1. Existing successful rows are resumed by ID and language. Archive each output before starting a fresh run and regrade if answers change. Run tools/audit_report.py to refresh this file. Earlier baseline logs are historical. Never use the raw model answers as legal guidance.
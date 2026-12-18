> Historical results before removal of reply templates. See [current 100-scenario audit](AUDIT.md).

# Nyaya Assist multilingual evaluation

17 December 2026 · Intel Core 5 120U · 16 GB installed RAM · CPU inference · Ollama 0.40.22

## Local choice

[Qwen3.5 4B](https://ollama.com/library/qwen3.5:4b) is the preferred of the two tested models for this laptop. The [model card](https://huggingface.co/Qwen/Qwen3.5-4B) identifies Apache 2.0 licensing. Ollama installed d8b0f5e9760c (3.3 GB). No external inference or paid API is needed. The existing model remains available.

## Same nine prompts, one retrieved excerpt each

Each model received three questions in each language, without app answer safeguards. Greedy decoding, thinking disabled, 4,096 context, 160 generated tokens maximum. Medians include initial load. Raw logs contain incorrect legal answers and are for evaluation only.

| Model | Median | Observations |
| --- | ---: | --- |
| [Qwen2.5 3B](qwen2.5-3b.json) | 8.84 s | Unusable Telugu and Roman Telugu on this set. Reversed a witness exception even in English. |
| [Qwen3.5 4B](qwen3.5-4b.json) | 13.17 s | Better English and Telugu readability. Gave an incorrect upper age in Telugu, confused a witness exception and produced unreliable Roman Telugu. |

The app uses fixed multilingual explanations when the top retrieval matches a reviewed code and PDF digest for [education](https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf#page=42), [lawyer access](https://cdnbbsr.s3waas.gov.in/s3ec0487f7ee4fdb57bdfd52179947211b/uploads/2024/08/2024082970.pdf#page=15), [witness attendance](https://cdnbbsr.s3waas.gov.in/s3ec0487f7ee4fdb57bdfd52179947211b/uploads/2024/08/2024082970.pdf#page=55), vehicle detention and legal aid. These explanations are separate from model generation.

## Reproduction

Start Nyaya Assist and run the following sequentially from the project root. Each run replaces the corresponding JSON log. The app test uses guest requests with saving disabled.

```powershell
.venv/Scripts/python -X utf8 tools/model_eval.py qwen2.5:3b
.venv/Scripts/python -X utf8 tools/model_eval.py qwen3.5:4b
.venv/Scripts/python -X utf8 tools/model_eval.py app
```

Retrieval passed 33/33 targeted checks. ID and digest coverage passed for 13,053 records. Telugu and transliterated keywords help search the existing English index. Unfamiliar spellings and mixed-language prompts can be missed. Source matching cannot establish that every generated claim is correct. Have a qualified legal reviewer check consequential answers.


## Final [app run](app.json)

All 15 requests returned the expected language tag and included the expected provision and official URL. Eleven used protected wording, including two for [Article 14](https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf#page=37) after the generator reversed a negation in Roman Telugu. Four used live generation (Article 14 English, Article 17 all three languages). Roman Telugu uses local transliteration of generated Telugu. Generated responses took 8.14–15.8 seconds with a median of 10.90 seconds. The app uses an 8,192-token context. Ollama reported 3.4 GB on CPU for the model.

The same prompts guided corrections, so this measures regression coverage only. Correct language tags and source links do not measure general legal accuracy. Emergency routing, reply overrides, guest privacy, login and history were also tested.

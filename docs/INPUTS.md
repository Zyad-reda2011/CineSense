# What each input does

Use the Main weighted vote for a new film. Main also contains a separate group of plot-only baselines that accept just the description. A metadata model with empty fields can yield a different prediction from a model trained only on plots. No translation is performed.

|Original column|Form field|Type|Required|Inputs|Processing|Missing|Language|Validation|
|---|---|---|---|---|---|---|---|---|
|description|Plot|Text|Yes|All|Lowercase, clean punctuation, word TF–IDF. Improved runs add character TF–IDF, length and flags.|Reject blank|English recommended|1–10,000 characters. Must survive cleaning.|
|title|Movie title|Text|No|Main + Editorial|Title terms or improved character patterns|Empty string|Unicode names|Up to 500 characters|
|actors|Cast|Text|No|Main + Editorial|Comma-separated people. Improved runs add cast count and missing/single flags.|Empty string|Unicode names|Up to 4,000 characters|
|directors|Directors|Text|No|Main + Editorial|Comma-separated people. Preserves director roles.|Empty string|Unicode names|Up to 2,000 characters|
|country|Production countries|Text|No|Main + Editorial|Comma-separated countries. Trained vocabulary.|Empty string|English names|Up to 1,000 characters|
|year|Release year|Integer|No|Main + Editorial|Median, min–max, clip. Improved runs also use a decade.|Training median. Missing bands use training mode.|Language independent|1880–2100|
|duration|Runtime (min)|Integer|No|Main + Editorial|Median, min–max, clip. Improved runs also use a 10-minute band capped at 180 min.|Training median. Missing bands use training mode.|Language independent|1–3,000 minutes|
|humor|Humor|Integer|Yes|Editorial only|Baseline uses fitted scale. Improved uses level indicator and half-value, both weighted 0.15.|Reject incomplete scores|Language independent|Recorded FilmTV value 0–5|
|rhythm|Rhythm|Integer|Yes|Editorial only|Baseline uses fitted scale. Improved uses level indicator and half-value, both weighted 0.15.|Reject incomplete scores|Language independent|Recorded FilmTV value 0–5|
|effort|Effort|Integer|Yes|Editorial only|Baseline uses fitted scale. Improved uses level indicator and half-value, both weighted 0.15.|Reject incomplete scores|Language independent|Recorded FilmTV value 0–5|
|tension|Tension|Integer|Yes|Editorial only|Baseline uses fitted scale. Improved uses level indicator and half-value, both weighted 0.15.|Reject incomplete scores|Language independent|Recorded FilmTV value 0–5|
|erotism|Erotism|Integer|Yes|Editorial only|Baseline uses fitted scale. Improved uses level indicator and half-value, both weighted 0.15.|Reject incomplete scores|Language independent|Recorded FilmTV value 0–5|

The validation bounds are app limits chosen to include this catalogue and reject obvious mistakes. The original file spans 1897–2023. The training rows span 1911–2023. Predictions outside the observed period deserve extra caution. Numbers may be omitted or sent as JSON null. Omit absent strings or send an empty string. The UI uses commas between names to preserve the cast count computed before the richer delimiter cleanup.

Unknown terms contribute no matching vocabulary features. Character sequences can still match parts of unseen titles. One-hot encoders ignore unseen categories. The notebook’s 0–5 editorial rule includes erotism 5, which had no training example in this run. The improved model still sees its numeric half-value, and the baseline clips it to the fitted scale. Zero is a recorded value. It must never stand in for a missing assessment.

The five scores are human judgments about the film. Use the source values, without trying to infer them from genre. Humor may track Comedy and tension may track Thriller. These numeric columns contain no explicit genre strings. Reviewers may have known the label, and the timing of assignment is unknown. This creates a risk of indirect leakage and limits the usefulness of Editorial for a new release. The app excludes notes, all votes and ratings outside these five, IDs and genre. Free text can still give away a genre if the author names it. Use a neutral plot for a fair demo.

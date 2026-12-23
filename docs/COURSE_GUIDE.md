# CineSense AI · Course discussion guide

## One-minute explanation

We predict the one catalogue genre attached to each FilmTV movie. We trained several classifiers on the same split, selected settings using validation accuracy and used macro F1 to settle ties. The original hard vote reached 62.52% test accuracy. We added character patterns, separated the credit vocabularies and combined full class scores. The resulting Main vote reached 66.20%. Editorial reached 69.30% with five extra reviewer judgments. We use Main when those judgments are unavailable. The benchmark was reused from earlier work, so a new independent dataset would be needed for a fresh estimate.

## What runs where

| Stage | Code | What happens |
|---|---|---|
| Train in Colab | Original §§1–21 | Read the CSV, clean it, split once, fit transforms and classifiers, select weights and evaluate. |
| Export once | New §22 and export_project.py | Save fitted components separately. Recreate each result after a reload and write the aggregate tables. |
| Start the service | backend/main.py | Read the catalogue, input schema and aggregate results. Load each trusted estimator only on its first use and cache it for the process. |
| Enter a film | frontend/src/pages/Studio.jsx | Assemble the seven allowed movie fields or just the description. Add a nested editorial object only in Editorial. |
| Validate | backend/schemas.py | Reject extra keys, incompatible models, invalid numbers, blank plots and incomplete scores. |
| Transform | backend/preprocessing.py | Run the same cleaning and fitted transforms as in the notebook. Each requested input block is computed once per request. |
| Predict | backend/prediction.py | Use the saved class order to interpret category scores. Apply the selected classifier or vote. |
| Display | frontend/src/components/Results.jsx | Show the label, ranked alternatives when available, isolated model timing, agreement and benchmark metrics. |

React calls the configured FastAPI URL using Fetch. The browser receives JSON. Joblib files never move to the browser. No application database is used. An example prediction request to `POST /predict` follows.

```json
{
  "mode": "Main",
  "model_id": "vote-main",
  "movie": {
    "description": "A crew discovers an alien city on a distant planet.",
    "year": 2023,
    "duration": 112
  }
}
```

For `POST /compare`, replace `model_id` with `"model_ids": ["vote-main", "lr-main", "svm-main", "nb-0.03"]`. Keep the same movie. Editorial requires the five recorded integers inside `movie.editorial`. Get examples from `GET /features`. The three plot-only models use mode Main, accept just the description and have profile Plot. Lists can contain one or more distinct compatible IDs.

Both POST routes return a results array. Each item carries the predicted genre, optional probability, score type, ranked entries, per-model milliseconds and test metrics. Shared preprocessing and first loads appear once under `preparation_ms`. Model timing includes any extra scoring for the top three. It excludes the HTTP trip. A vote calls its members, so comparing a vote with its own members counts related computations. Tiny time differences vary with the hardware and cache.

| Read-only endpoint | Purpose |
|---|---|
| /health | Process readiness and cache count |
| /models | Registered IDs, profiles, class order and ensemble membership |
| /features | Field map, Pydantic schema, observed levels, countries and example inputs |
| /metrics | Validation and test metrics, majority reference and weight search |
| /dataset-statistics | Aggregated data with raw, eligible and training populations kept distinct |
| /confusion-matrix/vote-main?split=test | Ordered labels and a count matrix. Replace the ID or choose validation. |
| /docs | Interactive FastAPI request examples |

## Notebook audit

The original CSV contains 41,399 rows and 19 columns. It has 30 nonmissing genre values. The target is **genre**. The ID is a deduplication key. Notes, votes and scores outside the five Editorial fields have no role in prediction. See [the full mapping](INPUTS.md).

Cleaning removed 1,632 rows with unusable plots or labels. Conflicting plots, IDs or complete title/year/director keys removed a further 103 rows. Another 42 repeated records were removed. Among the remaining 39,622 films, 23 genres had at least 100 cases. The threshold excluded 257 films. The stratified split with seed 42 produced 27,555 training movies and 5,905 each for validation and test. Vocabulary, medians, categories and scales were fitted on training rows only.

The supplied descriptions are predominantly English. In the raw file, 39,732 of 39,857 nonmissing plots matched at least one of ten common English words. The Italian marker check matched 246. The two word lists overlap in possible use, and neither is a language detector. English is the demonstrated language. The model does no translation.

**Editorial risk.** On training data, 955 of 1,357 films with humor ≥ 3 were Comedy (70.4%). Below 3, 5,336 of 26,198 were Comedy (20.4%). Of 1,171 distinct five-score combinations, 682 occurred with multiple genres. These judgments carry strong genre clues but are not a one-to-one encoding. A reviewer might already know the genre. The data do not establish when the judgments were made. Exclude them from normal predictions and never supply guessed scores. The form rejects a partial set even though the original automatic notebook helper would fall back to Main.

### How the features evolved

- The baseline normalizes punctuation and case, retains Unicode letters and joins multiword names with role prefixes. Description TF–IDF uses English stop words, unigrams and bigrams, sublinear frequency, minimum document count 2 and at most 30,000 terms. A second vocabulary covers title and metadata. The matrix order is plot, metadata, year and duration. Median imputation and clipped min–max scaling keep values nonnegative. Plot-only runs use just the first 30,000 columns.
- The improved version adds up to 70,000 plot word terms, 44,000 plot character patterns and 25,000 title character patterns. Character lengths are 3–5. Actors, directors and countries get separate binary term vocabularies. The feature block multipliers are 1, 0.70, 0.50, 0.85, 0.75 and 0.35 in that order. Imputed one-hot bands get 0.18, scaled numeric features get 0.20 and the cast and plot indicators get 0.14. The result has 169,051 Main columns.
- The original Editorial baseline appends five median-imputed scaled scores. The improved one appends both level indicators and half-values with a 0.15 multiplier, reaching 169,085 columns. Its Naive Bayes member still consumes the Main columns only. No text notes are used.

### What the 25 options mean

| Group | Fitted models and votes |
|---|---|
| Plot only · 3 | Baseline Naive Bayes, logistic regression and LinearSVC on description TF–IDF |
| Main · 18 | 12 baseline metadata estimators, one hard vote, two improved Naive Bayes variants, improved logistic and SVM models, one weighted vote |
| Editorial · 4 | One baseline Naive Bayes with scores, improved logistic and SVM models with scores, one weighted vote |

There are 22 fitted classifiers plus 3 voting rules. The 32 validation grid rows are trials of weights on existing estimators. The majority reference has no trained classifier. Neither the separate V4 project nor XGBoost or random forests are present in this notebook.

**Baseline selection.** Compare no class weighting with balanced LR and SVM at C=1. Freeze the better choice per family. Try NB smoothing 0.1, 0.5, 1, LR C of 0.1, 1, 10 and SVM C of 0.1, 0.5, 1, 2. Hard voting uses NB α=0.1, balanced SVM C=1 and LR C=10. An all-different tie goes to NB because it ranked highest on validation among the three. Exclude 6-Edit from original Main selection.

**Improved selection.** The averaged SGD logistic classifier uses log loss and α=0.00003. LinearSVC uses C=0.5. Both use balanced sample weights raised to 0.65. MultinomialNB uses α of 0.01 or 0.03 on the unextended Main input. For each mode, 2 smoothing values × 2 SVM multipliers × 4 NB multipliers give 16 trials. The candidate multipliers are 2 or 4 and 0.2, 0.3, 0.4 or 0.5. Choose validation accuracy first and macro F1 second. The supplied Main result uses α=0.03 and Editorial uses α=0.01. Both use the following ranking rule for each genre.

```text
score = logistic decision + 2 × SVM margin + 0.4 × NB log probability
prediction = genre with the largest score
```

The original code uses the same 23-label order for every term. A different order would mix evidence for unrelated genres. The exporter and server check the ordering. No model is trained when the API starts.

## How to read the results

| Frozen selection | Validation accuracy | Test accuracy | Macro precision | Macro recall | Macro F1 | Weighted F1 | Correct |
|---|---:|---:|---:|---:|---:|---:|---:|
| Baseline hard vote | 61.78% | 62.52% | 48.19% | 35.60% | 38.95% | 60.63% | 3,692 |
| Main weighted vote | 66.47% | 66.20% | 52.60% | 44.84% | 47.08% | 65.10% | 3,909 |
| Editorial weighted vote | 69.43% | 69.30% | 56.17% | 46.34% | 49.05% | 68.15% | 4,092 |

All test rows use 5,905 films. Main gained 217 correct labels compared with the hard vote. Editorial gained 183 more with extra information and a different smoothing choice. Several factors changed, so this comparison cannot isolate a single cause.

Native probabilities appear only for models that expose predict_proba. The SVM has a margin, and the weighted vote has a sum on its own scale. A hard vote supplies a label only. Avoid interpreting magnitude across unlike score types. A separate calibration experiment could fit a calibrator with training-only folds and evaluate it using a fresh protocol. No such transformation is applied here.

## Questions for the discussion

1. **Why is this multiclass?** The catalogue gives one label per movie. A film that mixes genres still has a single evaluation target.
2. **Why split before fitting TF–IDF?** Otherwise validation and test text would influence vocabulary and term rarity.
3. **Why stratify and weight?** Stratification keeps class proportions stable across partitions. Weighting changes how much each training error costs. There is no SMOTE.
4. **Why use a weighted vote?** Hard voting discards all preferences below first place. Combining class scores can preserve useful evidence. Validation determines whether that helps.
5. **Why does the app show no confidence for the weighted vote?** The combined numbers rank genres. They have no calibrated probability meaning.
6. **Why can the highest accuracy model lose on macro F1?** Large classes dominate accuracy. For example, the exported Main logistic model reaches 48.75% test macro F1 against 47.08% for the Main vote. Its accuracy is lower. We kept the original accuracy-based selection.
7. **What happens to a new actor?** The word vocabulary ignores an unseen full name. Cast-size indicators and known words can still contribute.
8. **Does all-model agreement prove the answer?** No. Classifiers share data, and the ensemble directly reuses its members. They can make correlated errors.
9. **Why avoid claiming 69.30% for a new movie?** The five Editorial scores might be unavailable or influenced by prior genre knowledge. Main is the more realistic benchmark.
10. **What would you improve next?** Freeze a protocol before inspecting a fresh holdout. Consider grouping films by franchise or year and evaluate minority-class recall and calibration alongside accuracy.

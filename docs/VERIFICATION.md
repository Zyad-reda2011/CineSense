# Verification and provenance

These measurements describe the supplied CineSense release. After a new Colab export, use its own score files, registry and reload check to describe that run.

## What was checked

- The original FilmTV notebook in the saved Improved pack was byte-identical to the supplied notebook. The source CSV ZIP matched the one in both the Improved and Team packs. The original 142 code and markdown cells, including their saved outputs, were retained.
- The original fitted Improved objects and three hard-vote members came from the two saved Joblib bundles. The original baseline training cells were replayed to recover 13 additional classifiers absent from those bundles. The baseline results CSV, including its validation rows, matched the original export byte for byte. No improved member was refitted.
- The original hard vote and both weighted votes reproduced all three saved test confusion matrices. The two improved summary rows matched the original CSV to the exported decimal precision. The training and evaluation protocol and validation winners were preserved.
- For all 25 inference configurations, the notebook reference and the reloaded serving path agreed on all 5,905 validation and 5,905 test labels. This is 295,250 label comparisons, with repeated films across models. All fitted class orders were checked. The 22 additional test rows are post-selection diagnostics. They did not influence fitting, weights or selection.
- A clean Python environment installed the pinned backend requirements. Live HTTP testing covered every configuration individually and in its compatibility group. For each one the comparison returned the same label, ranked entries and probability field as the individual POST. All 50 confusion matrices had the correct totals, traces and label order. CORS preflight, missing metadata, unknown names, unusual punctuation, Unicode, missing and out-of-range scores, unseen levels, numeric bounds, forbidden fields, empty plots, duplicate IDs and mixed profiles were tested.
- A clean npm install from the lockfile and Vite production build succeeded. A headless Chromium session used the production site and a local Uvicorn server. Tests exercised all five pages at 1440 and 390 pixels, the sample prediction, Main vote against its members, Compare all, incomplete Editorial input blocking, valid Editorial comparisons, plot-only comparisons, reset, country search, metric selection and confusion-matrix controls. The network requests omitted inactive inputs.

## Resource check

A local Linux CPU run with Python 3.12 and one Uvicorn worker gave the following results. These are illustrative observations from one run, not latency guarantees. Peak memory was sampled from the worker process at roughly 10 ms intervals.

| Check | Measurement |
|---|---:|
| Process start through a successful health response | 1.71 seconds |
| Resident memory at readiness | 161 MiB |
| First Main weighted request, including loading and local HTTP | 2.09 seconds |
| Repeated request, including preprocessing and local HTTP | 30 ms |
| Resident memory after all models had been used | 743 MiB |

## Scope

Testing used a local Linux runtime and headless Chromium. The full Colab browser session, interactive download prompt, Windows batch launcher, macOS setup, hosted services, concurrent traffic and other browsers were not tested. Local execution used the actual saved winning models, the original notebook helpers, a replay of baseline training and the appended export code. The course benchmark was previously inspected. It cannot establish performance on a new independent sample.

No external deployment was made. The browser does not call a hosted ML provider. The original catalogue remains under notebook/data in the private ZIP. The API exposes only permitted prediction inputs from four example films and aggregate tables, alongside model metadata and inference results.

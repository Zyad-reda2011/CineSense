"""Export an already trained notebook session. This file is used only at export time."""

from pathlib import Path
import json
from importlib.metadata import version
import joblib
import numpy as np
import pandas as pd
import sklearn
from scipy.sparse import hstack
from sklearn.metrics import confusion_matrix
from preprocessing import DETAILS, EDITORIAL
from prediction import Engine


def write(path, data):
    path.write_text(
        json.dumps(
            data, ensure_ascii=False, indent=2, allow_nan=False, default=lambda x: x.tolist()
        ),
        encoding="utf-8",
    )


def save_models(g, out):
    """g is the notebook namespace. Store each unique fitted classifier once."""
    for d in ["models", "artifacts", "metrics"]:
        (out / d).mkdir(exist_ok=True)
    for path in (out / "models").glob("*.joblib"):
        path.unlink()  # only the new, isolated export directory
    labels = g["genre_names"]
    saved = []

    def add(key, name, family, block, settings, estimator=None, **extra):
        mode = "Editorial" if block.endswith("_ed") else "Main"
        spec = dict(
            id=key,
            name=name,
            family=family,
            block=block,
            mode=mode,
            profile="Plot" if block == "plot" else mode,
            settings=settings,
            **extra,
        )
        if estimator is not None:
            assert np.array_equal(estimator.classes_, labels), key
            spec.update(
                kind="single",
                probability=hasattr(estimator, "predict_proba"),
                columns=int(estimator.n_features_in_),
            )
            joblib.dump(estimator, out / f"models/{key}.joblib", compress=3)
        else:
            spec["probability"] = False
        saved.append(spec)

    joblib.dump(g["prep"], out / "artifacts/baseline.joblib", compress=3)
    if g["editorial_id"]:
        joblib.dump(
            {"imputer": g["ed_imputer"], "scale": g["ed_scale"]},
            out / "artifacts/baseline_editorial.joblib",
            compress=3,
        )
    up = g["upgrade"]
    joblib.dump(
        {k: up[k] for k in ["prep", "flags", "editorial"]},
        out / "artifacts/improved.joblib",
        compress=3,
    )
    names = {"NB": "Naive Bayes", "SVM": "Linear SVM", "LR": "Logistic regression"}
    for key, est in g["models"].items():
        r = g["runs"][key]
        block = {"Metadata": "base", "Editorial": "base_ed", "Plot": "plot"}[r["inputs"]]
        add(
            key,
            names[r["model"]],
            "Baseline",
            block,
            r["setting"] + (" · balanced" if r["weights"] == "balanced" else ""),
            est,
        )
    add(
        "5-Vote",
        "Hard vote",
        "Baseline",
        "base",
        "Majority · first member breaks ties",
        kind="hard",
        members=g["vote_ids"],
    )
    for alpha, est in g["bayes_models"].items():
        add(f"nb-{alpha:g}", "Naive Bayes", "Improved", "rich", f"α = {alpha:g}", est)
    for mode, recipe in up["models"].items():
        slug = mode.lower()
        block = "rich_ed" if mode == "Editorial" else "rich"
        lr, svm, nb = f"lr-{slug}", f"svm-{slug}", f"nb-{recipe['alpha']:g}"
        add(
            lr,
            "Logistic regression",
            "Improved",
            block,
            f"SGD · α = {recipe['lr'].alpha:g}",
            recipe["lr"],
        )
        add(svm, "Linear SVM", "Improved", block, f"C = {recipe['svm'].C:g}", recipe["svm"])
        sw, nw = float(recipe["svm_weight"]), float(recipe["nb_weight"])
        add(
            f"vote-{slug}",
            "Weighted vote",
            "Improved",
            block,
            f"LR + {sw:g} × SVM + {nw:g} × NB",
            kind="weighted",
            members=[lr, svm, nb],
            svm_weight=sw,
            nb_weight=nw,
            alpha=float(recipe["alpha"]),
        )
    registry = dict(
        labels=labels,
        sklearn=sklearn.__version__,
        models=saved,
        baseline_winner=g["winner_id"],
        seed=g["SEED"],
    )
    write(out / "artifacts/registry.json", registry)
    # Keep web framework pins. Match the actual training versions for model loading.
    requirements = out / "requirements.txt"
    lines = requirements.read_text().splitlines()
    for i, line in enumerate(lines):
        package = line.partition("==")[0]
        if package in {"numpy", "scikit-learn", "joblib", "scipy", "pandas"}:
            lines[i] = f"{package}=={version(package)}"
    requirements.write_text("\n".join(lines) + "\n")
    print(f"Exported {len(saved)} configurations with {len(labels)} ordered labels.")


def save_context(g, out):
    raw, data, train = g["raw"], g["movies"], g["train"]
    countries = train.country.str.split(r"\s*[,;|/]\s*").explode().str.strip()
    countries = countries[countries.ne("")]
    durations = train.duration.dropna()
    hist = pd.cut(
        durations,
        bins=[-np.inf, 60, 75, 90, 105, 120, 135, 150, 180, 240, np.inf],
        labels=[
            "<60",
            "60–74",
            "75–89",
            "90–104",
            "105–119",
            "120–134",
            "135–149",
            "150–179",
            "180–239",
            "240+",
        ],
        right=False,
    )

    def series(s):
        return [{"name": str(k), "value": int(v)} for k, v in s.items()]

    plots = raw.description.dropna().str.lower()
    english = plots.str.contains(r"\b(?:the|of|and|his|her|with|from|their|this|is)\b")
    italian = plots.str.contains(r"\b(?:il|della|che|una|per|con|gli|nel|delle|sua|dalla)\b")
    stats = dict(
        raw=len(raw),
        columns=len(raw.columns),
        eligible=len(data),
        cleaned=int(g["before"].sum()),
        genres=series(data.genre.value_counts()),
        split={"Train": len(train), "Validation": len(g["valid"]), "Test": len(g["test"])},
        missing=series(raw.isna().sum().sort_values(ascending=False)),
        years=series(train.year.dropna().astype(int).value_counts().sort_index()),
        durations=series(hist.value_counts(sort=False)),
        countries=series(countries.value_counts()),
        language={
            "non_null": len(plots),
            "english_markers": int(english.sum()),
            "italian_markers": int(italian.sum()),
        },
    )
    write(out / "metrics/dataset.json", stats)
    demos = []
    # Real test inputs only. The true label never goes to the prediction endpoint.
    for _, row in g["test"].iterrows():
        cols = ["description", *DETAILS]
        if row[cols].isna().any() or not row.title or len(row.description) > 900:
            continue
        item = {k: row[k] for k in cols}
        if set(EDITORIAL).issubset(row.index) and row[EDITORIAL].notna().all():
            item["editorial"] = {k: int(row[k]) for k in EDITORIAL}
        if "Editorial" in g["upgrade"]["models"] and "editorial" not in item:
            continue
        demos.append(item)
        if len(demos) == 4:
            break
    enc = g["upgrade"]["editorial"]
    schema = dict(
        details=DETAILS,
        ratings=EDITORIAL,
        examples=demos,
        medians=dict(zip(["year", "duration"], g["prep"]["imputer"].statistics_)),
        levels={} if enc is None else dict(zip(EDITORIAL, enc.categories_)),
        countries=sorted(countries.unique().tolist()),
        fields=json.loads((out / "input_fields.json").read_text(encoding="utf-8")),
    )
    write(out / "artifacts/features.json", schema)
    print("Aggregates and example inputs written.", stats["split"], stats["language"])


def original_inputs(g, rows, allow_ed):
    """Use the live notebook functions as a separate reference for the exported API."""
    base = g["make_matrix"](rows, g["prep"])
    x = {
        "base": base,
        "plot": g["make_matrix"](rows, g["prep"], False),
        "rich": g["transformed_movies"](rows, g["upgrade"]),
    }
    if allow_ed and g["editorial_id"]:
        more = g["ed_scale"].transform(g["ed_imputer"].transform(rows[EDITORIAL]))
        x["base_ed"] = hstack([base, more], format="csr")
    if allow_ed and "Editorial" in g["upgrade"]["models"]:
        x["rich_ed"] = g["append_scores"](x["rich"], rows, g["upgrade"]["editorial"])
    return x


def reference(g, rows, x, spec):
    key, mode = spec["id"], spec["mode"]
    if spec["kind"] == "weighted":
        return g["predict_mode"](rows, x["rich"], g["upgrade"], mode)
    if spec["kind"] == "hard":
        return g["predict_labels"]([g["models"][k] for k in g["vote_ids"]], x["base"])
    if key in g["models"]:
        est = g["models"][key]
    elif key.startswith("nb-"):
        est = g["bayes_models"][float(key[3:])]
    else:
        est = g["upgrade"]["models"][mode][key.split("-")[0]]
    return est.predict(x[spec["block"]])


def verify_and_score(g, out):
    """No fitting or selection here. Evaluate against the same fixed partitions."""
    write(out / "metrics/scores.json", {})
    engine = Engine(out)
    results = {key: {} for key in engine.models}
    cms = {key: {} for key in engine.models}
    for split, rows in [("validation", g["valid"]), ("test", g["test"])]:
        complete = set(EDITORIAL).issubset(rows.columns) and rows[EDITORIAL].notna().all().all()
        keys = [k for k, m in engine.models.items() if m["mode"] == "Main" or complete]
        actual = rows.genre.to_numpy()
        # Limit the simultaneous sparse matrices in a Colab runtime.
        chunks = {k: [] for k in keys}
        for start in range(0, len(rows), 1500):
            part = rows.iloc[start : start + 1500]
            ref_x = original_inputs(g, part, complete)
            live = engine.prepare(
                part[["description", *DETAILS] + (EDITORIAL if complete else [])], keys
            )
            for k in keys:
                expected = reference(g, part, ref_x, engine.models[k])
                observed = engine.classify(k, live)[0]
                np.testing.assert_array_equal(expected, observed, err_msg=f"{split} / {k}")
                chunks[k].append(observed)
            del ref_x, live
        for key, spec in engine.models.items():
            if key not in keys:
                results[key][split] = cms[key][split] = None
                continue
            pred = np.concatenate(chunks[key])
            scores = g["metrics"](actual, pred)
            if split == "validation" and key in g["runs"]:
                for measure, value in scores.items():
                    np.testing.assert_allclose(value, g["runs"][key][measure], atol=1e-12)
            if spec["kind"] == "weighted":
                if split == "test":
                    np.testing.assert_array_equal(pred, g["upgraded_predictions"][spec["mode"]])
                else:
                    for metric, value in scores.items():
                        np.testing.assert_allclose(
                            value, g["best"].loc[spec["mode"], metric], atol=1e-12
                        )
            if split == "test" and key == g["winner_id"]:
                np.testing.assert_array_equal(pred, g["test_predictions"])
            results[key][split] = dict(
                **scores, correct=int((pred == actual).sum()), total=len(rows)
            )
            cms[key][split] = confusion_matrix(actual, pred, labels=engine.labels)
        print(f"Reload verified for {len(keys)} configurations × {len(rows):,} {split} movies.")
    # Mark the original benchmark results separately from additional diagnostics.
    for key, spec in engine.models.items():
        results[key]["original_test"] = key == g["winner_id"] or spec["kind"] == "weighted"
        write(out / f"metrics/{key}.json", cms[key])
    report = dict(
        runs=results,
        grid=g["grid"].to_dict("records"),
        majority=g["baseline"],
        majority_label=g["majority_label"],
        units="fractions",
    )
    write(out / "metrics/scores.json", report)
    g["grid"].to_csv(out / "metrics/weight_search.csv", index=False)
    records = [
        dict(model_id=k, split=split, **r[split])
        for k, r in results.items()
        for split in ["validation", "test"]
        if r[split] is not None
    ]
    pd.DataFrame(records).to_csv(out / "metrics/evaluation.csv", index=False)
    for key, r in results.items():
        if r["original_test"] and r["test"]:
            print(
                key,
                f"validation {r['validation']['accuracy']:.2%} | test {r['test']['accuracy']:.2%}",
            )

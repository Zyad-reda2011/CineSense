"""Inference only. Serving never calls fit or loads paths supplied by a client."""

import json
import time
from pathlib import Path
from threading import RLock
import joblib
import numpy as np
import pandas as pd
import sklearn
from preprocessing import build_inputs, DETAILS

ROOT = Path(__file__).resolve().parent


def read_json(path):
    return path.read_text(encoding="utf-8")


class Engine:
    def __init__(self, root=ROOT):
        self.root = Path(root)
        self.registry = json.loads(read_json(self.root / "artifacts/registry.json"))
        if self.registry["sklearn"] != sklearn.__version__:
            raise RuntimeError("Install the scikit-learn version in backend/requirements.txt.")
        self.models = {m["id"]: m for m in self.registry["models"]}
        self.labels = np.array(self.registry["labels"])
        self.metrics = json.loads(read_json(self.root / "metrics/scores.json"))
        self.cache = {}
        self.lock = RLock()
        for key, spec in self.models.items():
            if spec["kind"] == "single" and not (self.root / f"models/{key}.joblib").is_file():
                raise FileNotFoundError(
                    f"Missing fitted estimator {key}. Extract the full project ZIP."
                )
            if not set(spec.get("members", [])).issubset(self.models):
                raise ValueError(f"Missing ensemble member in {key}")

    def load(self, key):
        with self.lock:
            if key not in self.cache:
                folder = "models" if key in self.models else "artifacts"
                obj = joblib.load(self.root / folder / f"{key}.joblib")
                if folder == "models" and not np.array_equal(obj.classes_, self.labels):
                    raise RuntimeError(f"Class order mismatch in {key}. Re-export the project.")
                self.cache[key] = obj
            return self.cache[key]

    def prepare(self, rows, ids):
        blocks = set()
        for key in ids:
            for member in self.models[key].get("members", [key]):
                self.load(member)
                blocks.add(self.models[member]["block"])
        return build_inputs(rows, blocks, self.load)

    def classify(self, key, x, details=False):
        """Return actual labels plus optional native probabilities or ranking scores."""
        spec = self.models[key]
        if spec["kind"] == "weighted":
            lr, svm, nb = [self.load(k) for k in spec["members"]]
            matrix = x[spec["block"]]
            scores = (
                lr.decision_function(matrix)
                + spec["svm_weight"] * svm.decision_function(matrix)
                + spec["nb_weight"] * nb.predict_log_proba(x["rich"])
            )
            return self.labels[scores.argmax(axis=1)], scores, "weighted score"
        if spec["kind"] == "hard":
            a, b, c = [self.load(k).predict(x["base"]) for k in spec["members"]]
            return np.where(b == c, b, a), None, "labels only"

        model, matrix = self.load(key), x[spec["block"]]
        predictions = model.predict(matrix)
        if not details:
            return predictions, None, None
        if hasattr(model, "predict_proba"):
            proba = model.predict_proba(matrix)
            if np.isfinite(proba).all():
                return predictions, proba, "probability"
        if hasattr(model, "decision_function"):
            return predictions, model.decision_function(matrix), "decision score"
        return predictions, None, "labels only"

    def predict(self, request, ids):
        if any(k not in self.models for k in ids):
            raise ValueError("Unknown model ID. Refresh the list of models.")
        if any(self.models[k]["mode"] != request.mode for k in ids):
            raise ValueError("Choose models from the requested input mode.")
        profiles = {self.models[k]["profile"] for k in ids}
        if len(profiles) != 1:
            raise ValueError("Compare models with the same input fields.")
        row = request.movie.row()
        if "Plot" in profiles and any(row[k] not in (None, "") for k in DETAILS):
            raise ValueError("Plot-only models accept just a description. Remove movie details.")
        started = time.perf_counter()
        x = self.prepare(pd.DataFrame([row]), ids)
        prep_ms = (time.perf_counter() - started) * 1000
        results = []
        for key in ids:
            start = time.perf_counter()
            pred, scores, kind = self.classify(key, x, details=True)
            elapsed = (time.perf_counter() - start) * 1000
            top, probability = [], None
            if scores is not None:
                order = np.argsort(-scores[0], kind="stable")[:3]
                top = [{"genre": str(self.labels[i]), "value": float(scores[0, i])} for i in order]
                if kind == "probability":
                    probability = float(scores[0, self.labels == pred[0]][0])
            results.append(
                dict(
                    model_id=key,
                    genre=str(pred[0]),
                    probability=probability,
                    top=top,
                    score_type=kind,
                    inference_ms=round(elapsed, 4),
                    test=self.metrics["runs"][key]["test"],
                )
            )
        return dict(
            mode=request.mode,
            profile=profiles.pop(),
            preparation_ms=round(prep_ms, 3),
            results=results,
            unanimous=len({r["genre"] for r in results}) == 1,
        )

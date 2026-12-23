"""Run in this directory with python -m uvicorn main:app."""

import os
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from prediction import Engine, ROOT, read_json
from schemas import Predict, Compare, Movie

app = FastAPI(title="CineSense AI", version="1.0")
default_origins = ",".join(
    f"http://{host}:{port}" for host in ("localhost", "127.0.0.1") for port in (5173, 4173)
)
origins = [
    s.strip().rstrip("/")
    for s in os.getenv("CORS_ORIGINS", default_origins).split(",")
    if s.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
engine = Engine()
schema = json.loads(read_json(ROOT / "artifacts/features.json"))
stats = json.loads(read_json(ROOT / "metrics/dataset.json"))


@app.get("/health")
def health():
    return {"status": "ready", "models": len(engine.models), "loaded_components": len(engine.cache)}


@app.get("/models")
def models():
    return engine.registry


@app.get("/features")
def features():
    return {**schema, "schema": Movie.model_json_schema()}


@app.get("/metrics")
def metrics():
    return engine.metrics


@app.get("/dataset-statistics")
def statistics():
    return stats


@app.get("/confusion-matrix/{model_id}")
def confusion(model_id: str, split: str = "test"):
    if model_id not in engine.models or split not in {"validation", "test"}:
        raise HTTPException(404, "Unknown model or partition.")
    matrix = json.loads(read_json(ROOT / "metrics" / f"{model_id}.json"))[split]
    if matrix is None:
        raise HTTPException(404, "This partition has no complete evaluation for this model.")
    return {"labels": engine.registry["labels"], "counts": matrix, "split": split}


def run(request, ids):
    try:
        return engine.predict(request, ids)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@app.post("/predict")
def predict(request: Predict):
    return run(request, [request.model_id])


@app.post("/compare")
def compare(request: Compare):
    return run(request, request.model_ids)

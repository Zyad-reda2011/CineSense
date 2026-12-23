"""Integration checks. Start Uvicorn first, then run python test_api.py."""

import os
import json
import time
from urllib import request, error
from collections import defaultdict
from math import isclose

URL = os.getenv("TEST_URL", "http://127.0.0.1:8000")


def call(path, body=None, expected=200, method=None, headers=None):
    req = request.Request(
        URL + path,
        json.dumps(body).encode() if body is not None else None,
        headers=headers or {"Content-Type": "application/json"},
        method=method,
    )
    try:
        with request.urlopen(req, timeout=90) as response:
            assert response.status == expected, (path, response.status, expected)
            return response.headers if method == "OPTIONS" else json.load(response)
    except error.HTTPError as exc:
        if exc.code == expected:
            return json.load(exc)
        raise AssertionError((path, exc.code, exc.read())) from exc


def run():
    registry, schema, stats, metrics = [
        call(p) for p in ["/models", "/features", "/dataset-statistics", "/metrics"]
    ]
    assert (
        sum(stats["split"].values())
        == stats["eligible"]
        == sum(v["value"] for v in stats["genres"])
    )
    assert call("/health")["models"] == len(registry["models"])
    origin = os.getenv("TEST_ORIGIN", "http://localhost:5173")
    headers = call(
        "/predict",
        method="OPTIONS",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert headers["Access-Control-Allow-Origin"] == origin
    sample = schema["examples"][0]
    groups = defaultdict(list)
    single = {}
    matrices = 0
    for spec in registry["models"]:
        key, profile = spec["id"], spec["profile"]
        groups[profile].append(key)
        film = dict(sample)
        if profile == "Plot":
            film = {"description": film["description"]}
        if profile != "Editorial":
            film.pop("editorial", None)
        single[key] = call("/predict", dict(mode=spec["mode"], model_id=key, movie=film))[
            "results"
        ][0]
        item = single[key]
        assert item["genre"] in registry["labels"]
        assert (item["probability"] is not None) == spec["probability"]
        if spec["probability"]:
            assert 0 <= item["probability"] <= 1
        if item["top"]:
            assert len(item["top"]) == 3 and item["top"][0]["genre"] == item["genre"]
        for split in ("validation", "test"):
            score = metrics["runs"][key][split]
            if score is None:
                continue
            cm = call(f"/confusion-matrix/{key}?split={split}")
            counts = cm["counts"]
            assert cm["labels"] == registry["labels"] and len(counts) == len(registry["labels"])
            assert sum(map(sum, counts)) == score["total"]
            assert sum(row[i] for i, row in enumerate(counts)) == score["correct"]
            assert isclose(score["accuracy"], score["correct"] / score["total"])
            matrices += 1
    for profile, ids in groups.items():
        film = dict(sample)
        mode = "Editorial" if profile == "Editorial" else "Main"
        if mode == "Main":
            film.pop("editorial", None)
        if profile == "Plot":
            film = {"description": film["description"]}
        reply = call("/compare", dict(mode=mode, model_ids=ids, movie=film))
        assert len(reply["results"]) == len(ids)
        for r in reply["results"]:
            for k in ["genre", "probability", "top", "score_type"]:
                assert r[k] == single[r["model_id"]][k]
        print(profile, len(ids), "models · individual and comparison outputs agree")
    base = dict(
        mode="Main",
        model_id="vote-main",
        movie={"description": "An astronaut’s orbit — étoiles! 🚀"},
    )
    assert call("/predict", base)["results"]
    call(
        "/predict",
        {**base, "movie": {**base["movie"], "country": "Neverland-XYZ", "actors": "Ω Uno, O'Neil"}},
    )
    bad = [
        {},
        {"description": ""},
        {"description": "  /// "},
        {"description": "  "},
        *[
            dict(description="Plot", **{k: v})
            for k, v in [
                ("duration", -1),
                ("year", 3000),
                ("year", True),
                ("duration", 2.25),
                ("duration", 0),
                ("genre", "Drama"),
                ("notes", "test"),
                ("year", "abc"),
                ("editorial", dict.fromkeys(schema["ratings"], 0)),
            ]
        ],
    ]
    for film in bad:
        call("/predict", {**base, "movie": film}, 422)
    call("/predict", {**base, "model_id": "missing"}, 422)
    call(
        "/predict",
        {**base, "model_id": "1-NB", "movie": dict(description="Plot", title="Extra")},
        422,
    )
    for ids in [[], ["1-NB", "vote-main"], ["1-NB", "1-NB"], ["no-model"]]:
        call("/compare", dict(mode="Main", model_ids=ids, movie=base["movie"]), 422)
    if "Editorial" in groups:
        edit = dict(mode="Editorial", model_id="vote-editorial")
        call("/predict", dict(**edit, movie=base["movie"]), 422)
        call("/predict", {**base, "model_id": "vote-editorial"}, 422)
        for scores in [
            {"humor": 2},
            dict.fromkeys(schema["ratings"], 6),
            dict.fromkeys(schema["ratings"], 1.2),
        ]:
            call("/predict", dict(**edit, movie={**base["movie"], "editorial": scores}), 422)
        call(
            "/predict",
            dict(**edit, movie={**base["movie"], "editorial": dict.fromkeys(schema["ratings"], 5)}),
        )
    call("/confusion-matrix/no-model", expected=404)
    print(
        matrices,
        "matrices checked. CORS, invalid requests, unknown names, scores and missing metadata passed.",
    )


if __name__ == "__main__":
    run()

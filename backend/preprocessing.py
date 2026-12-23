"""FilmTV feature order. The row helpers come from §§1, 16 and 18 of the notebook."""

import re
import pandas as pd
from scipy.sparse import hstack

NUMBERS = ["year", "duration"]
EDITORIAL = ["humor", "rhythm", "effort", "tension", "erotism"]
DETAILS = ["title", "actors", "directors", "country", *NUMBERS]


def clean_text(value):
    words = re.sub(r"[\W_]+", " ", str(value).lower())
    return words.strip()


def prepare_movies(rows):
    data = rows.copy()
    for col in ["description", "title", "actors", "directors", "country"]:
        data[col] = data[col].fillna("").astype(str)
    data["description"] = data["description"].map(clean_text)
    data["metadata"] = data["title"].map(clean_text)

    for col in ["actors", "directors", "country"]:
        tokens = []
        for entry in data[col]:
            names = [clean_text(name) for name in entry.split(",")]
            tokens.append(" ".join(col + "_" + name.replace(" ", "_") for name in names if name))
        data["metadata"] += " " + pd.Series(tokens, index=data.index)

    for col in NUMBERS:
        data[col] = pd.to_numeric(data[col], errors="coerce")
    return data


def make_matrix(rows, prep, include_metadata=True):
    plots = prep["plot"].transform(rows["description"])
    if not include_metadata:
        return plots
    names = prep["metadata"].transform(rows["metadata"])
    numbers = prep["imputer"].transform(rows[NUMBERS])
    numbers = prep["scale"].transform(numbers)
    return hstack([plots, names, numbers], format="csr")


def add_details(rows):
    data = rows.copy()
    data["cast_size"] = data["actors"].str.count(",") + data["actors"].ne("").astype(int)
    data["plot_size"] = data["description"].str.len()
    data["decade"] = data["year"] // 10
    data["length_band"] = data["duration"].clip(upper=180) // 10
    for col in ["actors", "directors", "country"]:
        data[col] = data[col].str.replace(r"\s*[,;|/]\s*", ",", regex=True).str.strip(",")
    return data


def flags(d):
    df = pd.DataFrame()
    df["empty_cast"] = d.actors.eq("").astype(int)
    df["single_actor"] = d.cast_size.eq(1).astype(int)
    df["cast_band"] = d.cast_size.clip(upper=9)
    df["plot_band"] = (d.plot_size // 100).clip(upper=9)
    return df


def append_scores(base_matrix, rows, encoder):
    levels = encoder.transform(rows[EDITORIAL])
    numbers = rows[EDITORIAL].to_numpy(dtype="float32") / 2
    extra = hstack([levels, numbers], format="csr")
    return hstack([base_matrix, 0.15 * extra], format="csr")


def transformed_movies(rows, fitted):
    data = add_details(prepare_movies(rows))
    if data["description"].eq("").any():
        raise ValueError("Please include a readable movie description.")
    main = fitted["prep"].transform(data).astype("float32")
    indicators = fitted["flags"].transform(flags(data))
    return hstack([main, 0.14 * indicators], format="csr")


def build_inputs(rows, blocks, load):
    """Run each fitted transformation once per movie or evaluation batch."""
    x = {}
    if blocks & {"plot", "base", "base_ed"}:
        clean = prepare_movies(rows)
        prep = load("baseline")
        if "plot" in blocks:
            x["plot"] = make_matrix(clean, prep, False)
        if blocks & {"base", "base_ed"}:
            x["base"] = make_matrix(clean, prep)
        if "base_ed" in blocks:
            ed = load("baseline_editorial")
            more = ed["scale"].transform(ed["imputer"].transform(rows[EDITORIAL]))
            x["base_ed"] = hstack([x["base"], more], format="csr")
    if blocks & {"rich", "rich_ed"}:
        rich = load("improved")
        x["rich"] = transformed_movies(rows, rich)
        if "rich_ed" in blocks:
            x["rich_ed"] = append_scores(x["rich"], rows, rich["editorial"])
    return x

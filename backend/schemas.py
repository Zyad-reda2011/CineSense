"""Only predictors are accepted. Raw genre, notes, votes and IDs are forbidden."""

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from preprocessing import clean_text, EDITORIAL


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Ratings(Strict):
    humor: int = Field(ge=0, le=5)
    rhythm: int = Field(ge=0, le=5)
    effort: int = Field(ge=0, le=5)
    tension: int = Field(ge=0, le=5)
    erotism: int = Field(ge=0, le=5)


class Movie(Strict):
    description: str = Field(min_length=1, max_length=10000)
    title: str = Field(default="", max_length=500)
    actors: str = Field(default="", max_length=4000)
    directors: str = Field(default="", max_length=2000)
    country: str = Field(default="", max_length=1000)
    year: int | None = Field(default=None, ge=1880, le=2100)
    duration: int | None = Field(default=None, ge=1, le=3000)
    editorial: Ratings | None = None

    @field_validator("description")
    @classmethod
    def readable(cls, value):
        if not clean_text(value):
            raise ValueError("Enter a plot with letters or numbers.")
        return value

    def row(self):
        values = self.model_dump(exclude={"editorial"})
        if self.editorial:
            values.update(self.editorial.model_dump(include=set(EDITORIAL)))
        return values


class Request(Strict):
    mode: Literal["Main", "Editorial"]
    movie: Movie

    @model_validator(mode="after")
    def check_scores(self):
        if self.mode == "Editorial" and self.movie.editorial is None:
            raise ValueError(
                "Editorial requires all five recorded scores. For a plot alone, use Main."
            )
        if self.mode == "Main" and self.movie.editorial is not None:
            raise ValueError("Remove editorial scores or select Editorial.")
        return self


class Predict(Request):
    model_id: str = Field(min_length=1, max_length=80)


class Compare(Request):
    model_ids: list[str] = Field(min_length=1, max_length=50)

    @field_validator("model_ids")
    @classmethod
    def distinct(cls, ids):
        if len(ids) != len(set(ids)):
            raise ValueError("Select each model only once.")
        return ids

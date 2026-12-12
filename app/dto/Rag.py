from typing import Any

from pydantic import BaseModel, Field


class IngestPathRequest(BaseModel):
    path: str = Field(min_length=5)


class IngestTextRequest(BaseModel):
    source_name: str = Field(min_length=1, max_length=160)
    text: str = Field(min_length=10, max_length=100000)


class IngestPathResponse(BaseModel):
    ingested: int
    skipped: int


class SourceItem(BaseModel):
    id: str
    text: str
    score: float
    metadata: dict[str, Any] | None = None


class QueryRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)


class QueryResponse(BaseModel):
    answer: str
    sources: list[SourceItem]


class StatsResponse(BaseModel):
    status: str
    collection: str
    points_count: int
    vector_size: int
    embedding_model: str
    llm_mode: str


from pydantic import BaseModel, Field
from typing import Optional


class CriteriaScore(BaseModel):
    name: str
    score: Optional[float] = None
    positive_count: int
    negative_count: int


class AnalyzeRequest(BaseModel):
    product_id: str
    product_name: str
    brand: Optional[str] = None
    claimed_benefits: list[str]


class SearchPipelineRequest(BaseModel):
    product_name: str
    brand: Optional[str] = None
    top_n: int = 5
    claimed_benefits: list[str] = Field(default_factory=list)


class LinkPipelineRequest(BaseModel):
    product_url: str
    claimed_benefits: list[str] = Field(default_factory=list)


class AnalyzeResponse(BaseModel):
    task_id: str
    status: str


class StatusResponse(BaseModel):
    product_id: str
    status: str
    step: str
    progress: int
    message: str


class ReviewDoc(BaseModel):
    id: str
    content: str
    source: str
    sentiment: Optional[str] = None
    keywords: list[str] = Field(default_factory=list)
    relevant_benefits: list[str] = Field(default_factory=list)

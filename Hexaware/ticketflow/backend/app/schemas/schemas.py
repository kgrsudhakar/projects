from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

Status = Literal["open", "in_progress", "resolved"]
Priority = Literal["low", "medium", "high", "urgent"]
Category = Literal["bug", "billing", "account", "feature_request", "general"]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- auth ----
class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserOut(ORM):
    id: int
    email: str
    role: str


class TokenOut(BaseModel):
    access_token: str
    user: UserOut


# ---- tickets ----
class TicketCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=3, max_length=5000)


class TicketUpdate(BaseModel):
    status: Status | None = None
    priority: Priority | None = None
    category: Category | None = None
    assignee_id: int | None = None  # explicit null = unassign (see exclude_unset)


class TicketOut(ORM):
    id: int
    title: str
    description: str
    status: Status
    priority: Priority
    category: str | None
    ai_category: str | None
    ai_priority: str | None
    ai_reply: str | None
    creator: UserOut
    assignee: UserOut | None
    created_at: datetime
    updated_at: datetime
    first_response_at: datetime | None


class CommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=3000)


class CommentOut(ORM):
    id: int
    ticket_id: int
    body: str
    author: UserOut
    created_at: datetime


class AgentCount(BaseModel):
    agent: str
    count: int


class MetricsOut(BaseModel):
    open: int
    in_progress: int
    resolved: int
    avg_first_response_seconds: float | None
    per_agent: list[AgentCount]

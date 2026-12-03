from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field
from app.schemas.common import ORMBase

ClaimStatus = Literal["Submitted", "Under Review", "Approved", "Rejected"]


class ClaimCreate(BaseModel):
    policy_id: int
    description: str = Field(min_length=10, max_length=2000)
    claim_amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    incident_date: date


class ClaimStatusUpdate(BaseModel):
    status: ClaimStatus


class ClaimResponse(ORMBase):
    id: int
    claim_number: str
    description: str
    claim_amount: Decimal
    incident_date: date
    status: str
    policy_id: int
    created_at: datetime

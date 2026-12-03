from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field, model_validator
from app.schemas.common import ORMBase

PolicyType = Literal["Health", "Life", "Vehicle", "Travel"]
PolicyStatus = Literal["Active", "Expired", "Pending"]


class PolicyCreate(BaseModel):
    holder_name: str = Field(min_length=2, max_length=120)
    policy_type: PolicyType
    premium: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date <= self.start_date:
            raise ValueError("End date must be after start date")
        return self


class PolicyResponse(ORMBase):
    id: int
    policy_number: str
    holder_name: str
    policy_type: str
    premium: Decimal
    start_date: date
    end_date: date
    status: str
    created_at: datetime

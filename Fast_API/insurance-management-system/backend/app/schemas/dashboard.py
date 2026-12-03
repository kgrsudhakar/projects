from pydantic import BaseModel


class DashboardStats(BaseModel):
    total_policies: int
    active_policies: int
    total_claims: int
    pending_claims: int

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.policy import Policy
from app.models.claim import Claim
from app.schemas.dashboard import DashboardStats

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_policies = db.query(func.count(Policy.id)).filter(
        Policy.owner_id == current_user.id
    ).scalar() or 0

    active_policies = db.query(func.count(Policy.id)).filter(
        Policy.owner_id == current_user.id,
        Policy.status == "Active",
    ).scalar() or 0

    total_claims = db.query(func.count(Claim.id)).filter(
        Claim.owner_id == current_user.id
    ).scalar() or 0

    pending_claims = db.query(func.count(Claim.id)).filter(
        Claim.owner_id == current_user.id,
        Claim.status.in_(["Submitted", "Under Review"]),
    ).scalar() or 0

    return DashboardStats(
        total_policies=total_policies,
        active_policies=active_policies,
        total_claims=total_claims,
        pending_claims=pending_claims,
    )

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.policy import Policy
from app.models.claim import Claim
from app.schemas.claim import ClaimCreate, ClaimResponse, ClaimStatusUpdate
from app.services.numbering import new_claim_number

router = APIRouter(prefix="/claims", tags=["Claims"])


@router.get("", response_model=list[ClaimResponse])
def list_claims(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Claim).filter(
        Claim.owner_id == current_user.id
    ).order_by(Claim.created_at.desc()).all()


@router.post("", response_model=ClaimResponse, status_code=status.HTTP_201_CREATED)
def create_claim(
    payload: ClaimCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    policy = db.query(Policy).filter(
        Policy.id == payload.policy_id,
        Policy.owner_id == current_user.id,
    ).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    if policy.status != "Active":
        raise HTTPException(status_code=400, detail="Claims require an active policy")
    if payload.incident_date < policy.start_date or payload.incident_date > policy.end_date:
        raise HTTPException(status_code=400, detail="Incident date is outside the policy period")

    claim = Claim(
        claim_number=new_claim_number(),
        description=payload.description,
        claim_amount=payload.claim_amount,
        incident_date=payload.incident_date,
        policy_id=policy.id,
        owner_id=current_user.id,
        status="Submitted",
    )
    db.add(claim)
    db.commit()
    db.refresh(claim)
    return claim


@router.patch("/{claim_id}/status", response_model=ClaimResponse)
def update_claim_status(
    claim_id: int,
    payload: ClaimStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    claim = db.query(Claim).filter(
        Claim.id == claim_id,
        Claim.owner_id == current_user.id,
    ).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    claim.status = payload.status
    db.commit()
    db.refresh(claim)
    return claim

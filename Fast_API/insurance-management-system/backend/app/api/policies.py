from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.policy import Policy
from app.schemas.policy import PolicyCreate, PolicyResponse
from app.services.numbering import new_policy_number

router = APIRouter(prefix="/policies", tags=["Policies"])


@router.get("", response_model=list[PolicyResponse])
def list_policies(
    search: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Policy).filter(Policy.owner_id == current_user.id)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Policy.policy_number.ilike(term)) |
            (Policy.holder_name.ilike(term)) |
            (Policy.policy_type.ilike(term))
        )
    return query.order_by(Policy.created_at.desc()).all()


@router.post("", response_model=PolicyResponse, status_code=status.HTTP_201_CREATED)
def create_policy(
    payload: PolicyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    policy = Policy(
        policy_number=new_policy_number(),
        holder_name=payload.holder_name,
        policy_type=payload.policy_type,
        premium=payload.premium,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status="Active",
        owner_id=current_user.id,
    )
    db.add(policy)
    db.commit()
    db.refresh(policy)
    return policy


@router.get("/{policy_id}", response_model=PolicyResponse)
def get_policy(
    policy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    policy = db.query(Policy).filter(
        Policy.id == policy_id,
        Policy.owner_id == current_user.id,
    ).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    return policy

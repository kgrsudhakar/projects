from uuid import uuid4


def new_policy_number() -> str:
    return f"POL-{uuid4().hex[:10].upper()}"


def new_claim_number() -> str:
    return f"CLM-{uuid4().hex[:10].upper()}"

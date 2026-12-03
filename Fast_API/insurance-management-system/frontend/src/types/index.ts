export interface User {
  id: number;
  full_name: string;
  email: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Policy {
  id: number;
  policy_number: string;
  holder_name: string;
  policy_type: "Health" | "Life" | "Vehicle" | "Travel";
  premium: string;
  start_date: string;
  end_date: string;
  status: string;
  created_at: string;
}

export interface Claim {
  id: number;
  claim_number: string;
  description: string;
  claim_amount: string;
  incident_date: string;
  status: "Submitted" | "Under Review" | "Approved" | "Rejected";
  policy_id: number;
  created_at: string;
}

export interface DashboardStats {
  total_policies: number;
  active_policies: number;
  total_claims: number;
  pending_claims: number;
}

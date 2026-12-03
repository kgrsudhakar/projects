# Phase 1

# Architecture

                   CLIENT
                     │
                     ▼
             REST Controller
                     │
                     ▼
               Request DTO
                     │
                     ▼
                 Service
                     │
              Business Logic
                     │
                     ▼
                Repository
                     │
                     ▼
               JPA/Hibernate
                     │
                     ▼
                PostgreSQL

# And response:

PostgreSQL
↓
Entity
↓
Service
↓
Response DTO
↓
Controller
↓
JSON
↓
Client

What is @SpringBootApplication?
What is @RestController?
Difference between Entity and DTO?
What does JpaRepository provide?
How does repository.save() reach PostgreSQL?
What is @Valid?
How does Pageable work?
Why use Specification?
Why use a Service layer?
How does GlobalExceptionHandler work?

# phase 2

![alt text](image.png)

![alt text](image-1.png)

![alt text](image-2.png)

![alt text](image-3.png)

React / Postman
│
┌────────────┴────────────┐
│ │
Register Login
│ │
▼ ▼
/auth/register /auth/login
│ │
▼ ▼
BCrypt Verify password
│ │
└────────────┬────────────┘
▼
JWT Token
│
▼
Authorization Header
Bearer eyJhbGci...
│
▼
JWT Filter
│
Validate token
│
Extract username
│
Extract role
│
▼
Spring Security
│
┌────────────┼────────────┐
▼ ▼ ▼
CUSTOMER AGENT ADMIN

# FinTrack API - Copilot Instructions

## 1. Technology Stack
- Runtime: Node.js with TypeScript
- Framework: Express.js (REST API)
- Database: MongoDB with Mongoose ORM
- Testing: Jest (with ts-jest) and Supertest

## 2. Architecture Conventions
- Enforce strict layered architecture: Model → Repository → Service → Controller/Route.
- Repositories handle all database queries (no raw database drivers allowed).
- Services handle pure business logic and math calculations.
- Controllers handle HTTP requests, responses, and DTO parsing.

## 3. Coding Standards
- Use TypeScript strict mode. Define explicit `interfaces` or `types` for all data structures, request bodies, and Mongoose schemas. Avoid `any`.
- All currency amounts MUST be represented and typed as integers (cents), never as floating-point numbers, to prevent financial rounding drift.
- Provide JSDoc/TSDoc documentation on all public methods and functions.
- Implement specific error handling and structured console logging.

## 4. Security Rules
- All API inputs must be strictly validated against TypeScript interfaces before processing.
- Enforce strict tenant authorization: Users can only access or delete their own transactions (ensure `req.user.id` matches the resource owner).

## 5. Testing Expectations
- Write unit tests using Jest.
- Test suites must cover at least 6 scenarios: equal splits, valid custom splits, invalid custom splits (validation failures), net balance math, single participant edge cases, and unauthorized access attempts.
import "express";

/**
 * Authenticated user/tenant context attached to the request by upstream
 * authentication middleware (e.g. a JWT verification middleware).
 */
export interface AuthContext {
  /** Authenticated user's id. */
  id: string;
  /** Tenant/organization the user belongs to. */
  tenantId: string;
}

declare module "express-serve-static-core" {
  interface Request {
    /** Populated by authentication middleware; absent for unauthenticated requests. */
    user?: AuthContext;
  }
}

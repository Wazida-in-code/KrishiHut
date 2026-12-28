import type { NextFunction, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { verifyJwt } from "../lib/jwt.ts";
import { usersCollection } from "../modules/users/users.model.ts";

export type AuthUser = {
  id: string;
  role: "user" | "operator" | "admin";
  email: string;
  name: string;
  isVerified: boolean;
};

/**
 * Request with authenticated user attached by JWT middleware.
 */
export interface AuthRequest extends Request {
  user?: AuthUser;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== "string") return null;
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token.trim();
}

async function getLatestUserByEmail(email: string): Promise<AuthUser | null> {
  const normalizedEmail = email.toLowerCase().trim();
  if (!normalizedEmail) return null;

  const user = await usersCollection.findOne({ email: normalizedEmail });
  if (!user || !user.email) return null;
  if ((user as Record<string, unknown>).isActive === false) return null;

  const role = user.role === "admin" || user.role === "operator" ? user.role : "user";
  return {
    id: String(user._id),
    role,
    email: String(user.email).toLowerCase().trim(),
    name: typeof user.name === "string" ? user.name : "",
    isVerified: user.isVerified === true,
  };
}

function unauthorized(res: Response) {
  return res.status(401).json({
    success: false,
    message: "Unauthorized. Missing, invalid, or expired token.",
    errors: [],
  });
}

function forbidden(res: Response, message = "Forbidden. You do not have access to this resource.") {
  return res.status(403).json({
    success: false,
    message,
    errors: [],
  });
}

/** Verifies JWT and attaches the authenticated user's email (from token) and latest DB profile to req.user. */
export const verifyToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = getBearerToken(req);
    if (!token) return unauthorized(res);

    const payload = verifyJwt(token);
    const email = String(payload.email || "").toLowerCase().trim();
    if (!email) return unauthorized(res);

    const dbUser = await getLatestUserByEmail(email);
    if (!dbUser) return unauthorized(res);

    req.user = dbUser;
    return next();
  } catch {
    return unauthorized(res);
  }
};

async function requireRole(req: AuthRequest, res: Response, expectedRole: AuthUser["role"]): Promise<AuthUser | null> {
  const token = getBearerToken(req);
  if (!token) {
    unauthorized(res);
    return null;
  }

  let payload;
  try {
    payload = verifyJwt(token);
  } catch {
    unauthorized(res);
    return null;
  }

  const email = String(payload.email || "").toLowerCase().trim();
  if (!email) {
    unauthorized(res);
    return null;
  }

  // Fetch latest user data from MongoDB when checking roles.
  const dbUser = await getLatestUserByEmail(email);
  if (!dbUser) {
    unauthorized(res);
    return null;
  }

  if (dbUser.role !== expectedRole) {
    forbidden(res);
    return null;
  }

  req.user = dbUser;
  return dbUser;
}

/** Allows only role user. */
export const verifyUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await requireRole(req, res, "user");
    if (!user) return;
    return next();
  } catch {
    return unauthorized(res);
  }
};

/** Allows only role operator. */
export const verifyOperator = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await requireRole(req, res, "operator");
    if (!user) return;
    return next();
  } catch {
    return unauthorized(res);
  }
};

/** Allows only role admin. */
export const verifyAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await requireRole(req, res, "admin");
    if (!user) return;
    return next();
  } catch {
    return unauthorized(res);
  }
};

/** Backward-compatible alias used by existing routes. */
export const requireAuth = verifyToken;

/** Backward-compatible alias used by existing routes. */
export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  return verifyAdmin(req, res, next);
};

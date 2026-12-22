import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import auth from "../modules/auth/auth.ts";

/**
 * Request with the authenticated user attached by requireAuth.
 * The user comes from the BetterAuth session (existing auth system).
 */
export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: string;
    email: string;
    name: string;
    isVerified: boolean;
  };
}

/** Verifies the BetterAuth session cookie and attaches the user to req. */
export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
        errors: [],
      });
    }

    const user = session.user as Record<string, unknown>;
    req.user = {
      id: String(user.id),
      role: String(user.role ?? "user"),
      email: String(user.email ?? ""),
      name: String(user.name ?? ""),
      isVerified: user.isVerified === true,
    };

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
      errors: [],
    });
  }
};

/** Allows only admins. Use after requireAuth. */
export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required.",
      errors: [],
    });
  }

  return next();
};

import { Router, type Request, type Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import auth from "./auth.ts";
import { usersCollection } from "../users/users.model.ts";
import { signJwt } from "../../lib/jwt.ts";
import { ObjectId } from "mongodb";

export const authTokenRouter = Router();

/**
 * POST /auth/token
 * Exchanges a valid BetterAuth session cookie for a JWT (docs/06 §2.2, docs/08 §2).
 */
authTokenRouter.post("/token", async (req: Request, res: Response) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please sign in first.",
        errors: [],
      });
    }

    const sessionUser = session.user as Record<string, unknown>;
    const sessionEmail = typeof sessionUser.email === "string" ? sessionUser.email.toLowerCase().trim() : "";
    const sessionId = typeof sessionUser.id === "string" ? sessionUser.id : "";

    if (!sessionEmail) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please sign in first.",
        errors: [],
      });
    }

    // Read latest role/user data from MongoDB (never trust frontend input).
    const dbUser =
      (sessionId && ObjectId.isValid(sessionId)
        ? await usersCollection.findOne({ _id: new ObjectId(sessionId) })
        : null) || (await usersCollection.findOne({ email: sessionEmail }));

    if (!dbUser || !dbUser.email || (dbUser as Record<string, unknown>).isActive === false) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please sign in first.",
        errors: [],
      });
    }

    const role = dbUser.role === "admin" || dbUser.role === "operator" ? dbUser.role : "user";
    const email = String(dbUser.email).toLowerCase().trim();
    const { token, expiresIn } = signJwt({
      email,
      userId: String(dbUser._id),
      role,
    });

    return res.status(200).json({
      success: true,
      data: { token, role, expiresIn },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to issue access token.",
      errors: [],
    });
  }
});

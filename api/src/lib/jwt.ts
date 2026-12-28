import crypto from "crypto";

type JwtPayload = {
  email: string;
  userId?: string;
  role?: string;
  exp: number;
  iat: number;
};

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }
  return secret;
}

function base64UrlEncode(value: string | Buffer): string {
  return Buffer.from(value)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Buffer.from(padded, "base64").toString("utf8");
}

function signPart(input: string, secret: string): string {
  return base64UrlEncode(crypto.createHmac("sha256", secret).update(input).digest());
}

export function signJwt(payload: { email: string; userId: string; role: string }, expiresInSeconds = 3600): { token: string; expiresIn: number } {
  const secret = getSecret();
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    email: payload.email,
    userId: payload.userId,
    role: payload.role,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = signPart(`${encodedHeader}.${encodedPayload}`, secret);

  return {
    token: `${encodedHeader}.${encodedPayload}.${signature}`,
    expiresIn: expiresInSeconds,
  };
}

export function verifyJwt(token: string): JwtPayload {
  const secret = getSecret();
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid token format.");
  }

  const [encodedHeader, encodedPayload, signature] = parts;
  const expected = signPart(`${encodedHeader}.${encodedPayload}`, secret);

  const sigBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    throw new Error("Invalid token signature.");
  }

  const header = JSON.parse(base64UrlDecode(encodedHeader)) as { alg?: string; typ?: string };
  if (header.alg !== "HS256" || header.typ !== "JWT") {
    throw new Error("Invalid token header.");
  }

  const payload = JSON.parse(base64UrlDecode(encodedPayload)) as JwtPayload;
  if (!payload || typeof payload.email !== "string" || !payload.email) {
    throw new Error("Invalid token payload.");
  }
  if (typeof payload.exp !== "number" || Math.floor(Date.now() / 1000) >= payload.exp) {
    throw new Error("Token expired.");
  }

  return payload;
}

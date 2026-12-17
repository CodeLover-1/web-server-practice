import crypto from "node:crypto";
import type { Request } from "express";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";

import {
  BadRequestError,
  UnauthorizedError,
} from "./api/errors.js";

export async function hashPassword(
  password: string,
): Promise<string> {
  return await argon2.hash(password);
}

export async function checkPasswordHash(
  password: string,
  hash: string,
): Promise<boolean> {
  return await argon2.verify(hash, password);
}

type payload = Pick<JwtPayload, "iss" | "sub" | "iat" | "exp">;

export function makeJWT(
  userID: string,
  expiresIn: number,
  secret: string,
): string {
  const issuedAt = Math.floor(Date.now() / 1000);
  const claims: payload = {
    iss: "chirpy",
    sub: userID,
    iat: issuedAt,
    exp: issuedAt + expiresIn,
  };

  return jwt.sign(claims, secret, { algorithm: "HS256" });
}

export function validateJWT(
  tokenString: string,
  secret: string,
): string {
  let decoded: string | JwtPayload;
  try {
    decoded = jwt.verify(tokenString, secret, {
      algorithms: ["HS256"],
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : "unknown error";
    throw new UnauthorizedError(
      `Invalid or expired token: ${reason}`,
    );
  }

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    decoded.sub.length === 0
  ) {
    throw new UnauthorizedError("Invalid token: missing subject");
  }

  return decoded.sub;
}

export function extractBearerToken(
  authorization: string | undefined,
): string {
  if (!authorization) {
    throw new BadRequestError("Authorization header is missing");
  }

  const parts = authorization.trim().split(/\s+/);

  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer") {
    throw new BadRequestError(
      "Authorization header must use the Bearer scheme",
    );
  }

  const token = parts[1].trim();
  if (token.length === 0) {
    throw new BadRequestError("Bearer token is missing");
  }

  return token;
}

export function getBearerToken(req: Request): string {
  return extractBearerToken(req.get("Authorization"));
}

export function getAPIKey(req: Request): string {
  const authorization = req.get("Authorization");

  if (!authorization) {
    throw new BadRequestError("API key is missing");
  }

  const parts = authorization.trim().split(/\s+/);

  if (
    parts.length !== 2 ||
    parts[0].toLowerCase() !== "apikey"
  ) {
    throw new BadRequestError(
      "Authorization header must use the ApiKey scheme",
    );
  }

  const key = parts[1].trim();

  if (key.length === 0) {
    throw new BadRequestError("API key is missing");
  }

  return key;
}

export function makeRefreshToken(): string {
  return crypto.randomBytes(32).toString("hex");
}


import { Request, Response } from "express";

import { getBearerToken, makeJWT } from "../auth.js";
import { UnauthorizedError } from "./errors.js";
import { config } from "../config.js";
import { getRefreshToken } from "../db/queries/refreshTokens.js";

const ACCESS_TOKEN_EXPIRES_IN_SECONDS = 60 * 60;

export async function handlerRefresh(
  req: Request,
  res: Response,
): Promise<void> {
  const token = getBearerToken(req);
  const refreshToken = await getRefreshToken(token);

  if (
    !refreshToken ||
    refreshToken.revokedAt !== null ||
    refreshToken.expiresAt <= new Date()
  ) {
    throw new UnauthorizedError(
      "Invalid or expired refresh token",
    );
  }

  const accessToken = makeJWT(
    refreshToken.userId,
    ACCESS_TOKEN_EXPIRES_IN_SECONDS,
    config.api.jwtSecret,
  );

  res.status(200).json({ token: accessToken });
}

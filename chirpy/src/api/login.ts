
import { Request, Response } from "express";

import { getUserByEmail } from "../db/queries/users.js";
import { createRefreshToken } from "../db/queries/refreshTokens.js";
import {
  checkPasswordHash,
  makeJWT,
  makeRefreshToken,
} from "../auth.js";
import { config } from "../config.js";
import { users } from "../db/schema.js";

const ACCESS_TOKEN_EXPIRES_IN_SECONDS = 60 * 60;
const REFRESH_TOKEN_EXPIRES_IN_MS = 60 * 24 * 60 * 60 * 1000;

type UserResponse = Omit<
  typeof users.$inferSelect,
  "hashedPassword"
>;

type LoginResponse = UserResponse & {
  token: string;
  refreshToken: string;
};

export async function handlerLogin(
  req: Request,
  res: Response,
): Promise<void> {
  const { email, password } = req.body;

  if (
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    res.status(401).json({
      error: "incorrect email or password",
    });
    return;
  }

  try {
    const user = await getUserByEmail(email);

    if (!user) {
      res.status(401).json({
        error: "incorrect email or password",
      });
      return;
    }

    const passwordMatches = await checkPasswordHash(
      password,
      user.hashedPassword,
    );

    if (!passwordMatches) {
      res.status(401).json({
        error: "incorrect email or password",
      });
      return;
    }

    const token = makeJWT(
      user.id,
      ACCESS_TOKEN_EXPIRES_IN_SECONDS,
      config.api.jwtSecret,
    );

    const refreshToken = makeRefreshToken();
    await createRefreshToken({
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(
        Date.now() + REFRESH_TOKEN_EXPIRES_IN_MS,
      ),
      revokedAt: null,
    });

    const userResponse: LoginResponse = {
      id: user.id,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      email: user.email,
      isChirpyRed: user.isChirpyRed,
      token,
      refreshToken,
    };

    res.status(200).json(userResponse);
  } catch (error) {
    res.status(401).json({
      error: "incorrect email or password",
    });
  }
}

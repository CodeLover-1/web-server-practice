
import { Request, Response } from "express";

import { getUserByEmail } from "../db/queries/users.js";
import { checkPasswordHash, makeJWT } from "../auth.js";
import { config } from "../config.js";
import { users } from "../db/schema.js";

const DEFAULT_EXPIRES_IN_SECONDS = 60 * 60;

type UserResponse = Omit<
  typeof users.$inferSelect,
  "hashedPassword"
>;

type LoginResponse = UserResponse & {
  token: string;
};

export async function handlerLogin(
  req: Request,
  res: Response,
): Promise<void> {
  const { email, password, expiresInSeconds } = req.body;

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

    const expiresIn =
      typeof expiresInSeconds === "number" &&
      Number.isFinite(expiresInSeconds)
        ? Math.min(
            expiresInSeconds,
            DEFAULT_EXPIRES_IN_SECONDS,
          )
        : DEFAULT_EXPIRES_IN_SECONDS;

    const token = makeJWT(
      user.id,
      expiresIn,
      config.api.jwtSecret,
    );

    const userResponse: LoginResponse = {
      id: user.id,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      email: user.email,
      token,
    };

    res.status(200).json(userResponse);
  } catch (error) {
    res.status(401).json({
      error: "incorrect email or password",
    });
  }
}

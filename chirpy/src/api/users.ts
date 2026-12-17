
import { Request, Response } from "express";

import {
  createUser,
  updateUser,
} from "../db/queries/users.js";
import {
  getBearerToken,
  hashPassword,
  validateJWT,
} from "../auth.js";
import {
  BadRequestError,
  UnauthorizedError,
} from "./errors.js";
import { config } from "../config.js";
import { users } from "../db/schema.js";

type UserResponse = Omit<
  typeof users.$inferSelect,
  "hashedPassword"
>;

export async function handlerCreateUser(
  req: Request,
  res: Response,
): Promise<void> {
  const { email, password } = req.body;

  if (
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    res.status(400).json({
      error: "Email and password are required",
    });
    return;
  }

  const hashedPassword = await hashPassword(password);

  const user = await createUser({
    email,
    hashedPassword,
  });

  if (!user) {
    res.status(409).json({
      error: "User already exists",
    });
    return;
  }

  const userResponse: UserResponse = {
    id: user.id,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    email: user.email,
    isChirpyRed: user.isChirpyRed,
  };

  res.status(201).json(userResponse);
}

export async function handlerUpdateUser(
  req: Request,
  res: Response,
): Promise<void> {
  let token: string;
  try {
    token = getBearerToken(req);
  } catch {
    throw new UnauthorizedError(
      "Missing or malformed access token",
    );
  }

  const userId = validateJWT(token, config.api.jwtSecret);

  const { email, password } = req.body;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.length === 0 ||
    password.length === 0
  ) {
    throw new BadRequestError(
      "Email and password are required",
    );
  }

  const hashedPassword = await hashPassword(password);

  const user = await updateUser(
    userId,
    email,
    hashedPassword,
  );

  if (!user) {
    throw new UnauthorizedError("User not found");
  }

  const userResponse: UserResponse = {
    id: user.id,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    email: user.email,
    isChirpyRed: user.isChirpyRed,
  };

  res.status(200).json(userResponse);
}

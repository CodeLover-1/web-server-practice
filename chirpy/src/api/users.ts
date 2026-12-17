
import { Request, Response } from "express";

import { createUser } from "../db/queries/users.js";
import { hashPassword } from "../auth.js";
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
  };

  res.status(201).json(userResponse);
}

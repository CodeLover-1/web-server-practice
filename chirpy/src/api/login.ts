
import { Request, Response } from "express";

import { getUserByEmail } from "../db/queries/users.js";
import { checkPasswordHash } from "../auth.js";
import { users } from "../db/schema.js";

type UserResponse = Omit<
  typeof users.$inferSelect,
  "hashedPassword"
>;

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

    const userResponse: UserResponse = {
      id: user.id,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      email: user.email,
    };

    res.status(200).json(userResponse);
  } catch (error) {
    res.status(401).json({
      error: "incorrect email or password",
    });
  }
}


import { Request, Response } from "express";

import { upgradeUserToChirpyRed } from "../db/queries/users.js";
import { NotFoundError } from "./errors.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function handlerPolkaWebhook(
  req: Request,
  res: Response,
): Promise<void> {
  const { event, data } = req.body ?? {};

  if (event !== "user.upgraded") {
    res.status(204).send();
    return;
  }

  const userId = data?.userId;

  if (
    typeof userId !== "string" ||
    !UUID_PATTERN.test(userId)
  ) {
    throw new NotFoundError("User not found");
  }

  const user = await upgradeUserToChirpyRed(userId);

  if (!user) {
    throw new NotFoundError("User not found");
  }

  res.status(204).send();
}

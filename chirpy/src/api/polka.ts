
import { Request, Response } from "express";

import { upgradeUserToChirpyRed } from "../db/queries/users.js";
import { getAPIKey } from "../auth.js";
import { config } from "../config.js";
import {
  NotFoundError,
  UnauthorizedError,
} from "./errors.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function handlerPolkaWebhook(
  req: Request,
  res: Response,
): Promise<void> {
  let apiKey: string;
  try {
    apiKey = getAPIKey(req);
  } catch {
    throw new UnauthorizedError("Invalid API key");
  }

  if (apiKey !== config.api.polkaKey) {
    throw new UnauthorizedError("Invalid API key");
  }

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


import { Request, Response } from "express";

import { getBearerToken } from "../auth.js";
import { revokeRefreshToken } from "../db/queries/refreshTokens.js";

export async function handlerRevoke(
  req: Request,
  res: Response,
): Promise<void> {
  const token = getBearerToken(req);

  await revokeRefreshToken(token);

  res.status(204).send();
}

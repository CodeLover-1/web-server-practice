
import { Request, Response } from "express";
import { config } from "../config.js";
import { deleteAllUsers } from "../db/queries/users.js";

export async function handlerReset(
  req: Request,
  res: Response,
): Promise<void> {
  if (config.api.platform !== "dev") {
    res.status(403).send("Forbidden");
    return;
  }

  config.api.fileServerHits = 0;

  await deleteAllUsers();

  res
    .set("Content-Type", "text/plain; charset=utf-8")
    .send("Hits reset to 0");
}

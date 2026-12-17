import { Request, Response } from "express";
import { config } from "../config.js";

export function handlerReset(
  req: Request,
  res: Response,
): void {
  config.fileServerHits = 0;

  res
    .set("Content-Type", "text/plain; charset=utf-8")
    .send("Hits reset to 0");
}
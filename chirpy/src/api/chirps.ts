
import { Request, Response } from "express";
import {
  createChirp,
  deleteChirp,
  getAllChirps,
  getChirp,
} from "../db/queries/chirps.js";
import {
  getBearerToken,
  validateJWT,
} from "../auth.js";
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "./errors.js";
import { config } from "../config.js";

const MAX_CHIRP_LENGTH = 140;

const profaneWords = [
  "kerfuffle",
  "sharbert",
  "fornax",
];

export async function handlerCreateChirp(
  req: Request,
  res: Response,
): Promise<void> {
  const token = getBearerToken(req);
  const userId = validateJWT(token, config.api.jwtSecret);

  const { body } = req.body;

  if (typeof body !== "string") {
    res.status(400).json({
      error: "Invalid chirp",
    });
    return;
  }

  if (body.length > MAX_CHIRP_LENGTH) {
    res.status(400).json({
      error: "Chirp is too long. Max length is 140",
    });
    return;
  }

  const words = body.split(" ");

  const cleanedWords = words.map((word: string) => {
    if (profaneWords.includes(word.toLowerCase())) {
      return "****";
    }

    return word;
  });

  const cleanedBody = cleanedWords.join(" ");

  const chirp = await createChirp({
    body: cleanedBody,
    userId,
  });

  res.status(201).json(chirp);
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function handlerGetAllChirps(
  req: Request,
  res: Response,
): Promise<void> {
  let authorId: string | undefined;
  const authorIdQuery = req.query.authorId;

  if (typeof authorIdQuery === "string" && authorIdQuery.length > 0) {
    if (!UUID_PATTERN.test(authorIdQuery)) {
      res.status(200).json([]);
      return;
    }

    authorId = authorIdQuery;
  }

  let sort: "asc" | "desc" = "asc";
  const sortQuery = req.query.sort;

  if (typeof sortQuery === "string" && sortQuery === "desc") {
    sort = "desc";
  }

  const chirps = await getAllChirps(authorId, sort);

  res.status(200).json(chirps);
}

export async function handlerGetChirp(
  req: Request,
  res: Response,
): Promise<void> {
  const chirpId = req.params.chirpId;

  if (typeof chirpId !== "string") {
    res.status(404).json({
      error: "Chirp not found",
    });
    return;
  }

  const chirp = await getChirp(chirpId);

  if (!chirp) {
    res.status(404).json({
      error: "Chirp not found",
    });
    return;
  }

  res.status(200).json(chirp);
}

export async function handlerDeleteChirp(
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

  const chirpId = req.params.chirpId;

  if (typeof chirpId !== "string") {
    throw new NotFoundError("Chirp not found");
  }

  const chirp = await getChirp(chirpId);

  if (!chirp) {
    throw new NotFoundError("Chirp not found");
  }

  if (chirp.userId !== userId) {
    throw new ForbiddenError(
      "You can only delete your own chirps",
    );
  }

  await deleteChirp(chirpId);

  res.status(204).send();
}

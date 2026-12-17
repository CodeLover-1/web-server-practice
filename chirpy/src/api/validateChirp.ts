import { Request, Response } from "express";
import { BadRequestError } from "./errors.js";

type Parameters = {
  body: string;
};

export async function handlerValidateChirp(
  req: Request,
  res: Response,
): Promise<void> {
  const params: Parameters = req.body;

  if (!params || typeof params.body !== "string") {
    res.status(400).json({
      error: "Invalid request body",
    });
    return;
  }

  if (params.body.length > 140) {
    throw new BadRequestError(
      "Chirp is too long. Max length is 140",
    );
  }

  const profaneWords = ["kerfuffle", "sharbert", "fornax"];

  const words = params.body.split(" ");

  const cleanedWords = words.map((word) => {
    if (profaneWords.includes(word.toLowerCase())) {
      return "****";
    }

    return word;
  });

  const cleanedBody = cleanedWords.join(" ");

  res.status(200).json({
    cleanedBody,
  });
}


import { db } from "../index.js";
import { NewChirp, chirps } from "../schema.js";
import { asc, desc, eq } from "drizzle-orm";

export async function createChirp(chirp: NewChirp) {
  const [result] = await db
    .insert(chirps)
    .values(chirp)
    .returning();

  return result;
}

export type ChirpSortOrder = "asc" | "desc";

export async function getAllChirps(
  authorId?: string,
  sort: ChirpSortOrder = "asc",
) {
  const orderBy =
    sort === "desc"
      ? desc(chirps.createdAt)
      : asc(chirps.createdAt);

  if (authorId !== undefined) {
    return await db
      .select()
      .from(chirps)
      .where(eq(chirps.userId, authorId))
      .orderBy(orderBy);
  }

  return await db
    .select()
    .from(chirps)
    .orderBy(orderBy);
}

export async function getChirp(id: string) {
  const [result] = await db
    .select()
    .from(chirps)
    .where(eq(chirps.id, id));

  return result;
}

export async function deleteChirp(id: string) {
  await db.delete(chirps).where(eq(chirps.id, id));
}

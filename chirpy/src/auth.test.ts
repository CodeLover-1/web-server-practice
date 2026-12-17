import { describe, it, expect, beforeAll } from "vitest";
import {
  hashPassword,
  checkPasswordHash,
  makeJWT,
  validateJWT,
} from "./auth.js";

describe("Password Hashing", () => {
  const password1 = "correctPassword123!";
  const password2 = "anotherPassword456!";
  let hash1: string;
  let hash2: string;

  beforeAll(async () => {
    hash1 = await hashPassword(password1);
    hash2 = await hashPassword(password2);
  });

  it("should return true for the correct password", async () => {
    const result = await checkPasswordHash(password1, hash1);
    expect(result).toBe(true);
  });

  it("should return false for an incorrect password", async () => {
    const result = await checkPasswordHash(password2, hash1);
    expect(result).toBe(false);
  });

  it("should produce a different hash for the same password", async () => {
    const secondHash = await hashPassword(password1);
    expect(secondHash).not.toBe(hash1);
    expect(await checkPasswordHash(password1, secondHash)).toBe(true);
  });
});

describe("JWT Creation and Validation", () => {
  const secret = "super-secret-signing-key";
  const userID = "3f2c9a1e-8b7d-4c6f-9a20-1e5d7b4c8f90";

  it("should create a token string", () => {
    const token = makeJWT(userID, 3600, secret);
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("should validate a token and return the user ID", () => {
    const token = makeJWT(userID, 3600, secret);
    expect(validateJWT(token, secret)).toBe(userID);
  });

  it("should reject an expired token", () => {
    const token = makeJWT(userID, -10, secret);
    expect(() => validateJWT(token, secret)).toThrow();
  });

  it("should reject a token signed with a different secret", () => {
    const token = makeJWT(userID, 3600, secret);
    expect(() => validateJWT(token, "wrong-secret")).toThrow();
  });

  it("should reject a malformed token", () => {
    expect(() => validateJWT("not.a.valid.jwt", secret)).toThrow();
  });
});

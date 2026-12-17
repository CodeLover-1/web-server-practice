import { describe, it, expect, beforeAll } from "vitest";
import type { Request } from "express";
import {
  hashPassword,
  checkPasswordHash,
  makeJWT,
  validateJWT,
  extractBearerToken,
  getBearerToken,
  getAPIKey,
  makeRefreshToken,
} from "./auth.js";
import { BadRequestError } from "./api/errors.js";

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

describe("Bearer Token Extraction", () => {
  const token = "header.payload.signature";

  it("should extract the token from a valid Bearer header", () => {
    expect(extractBearerToken(`Bearer ${token}`)).toBe(token);
  });

  it("should handle extra whitespace around the header and token", () => {
    expect(extractBearerToken(`   Bearer    ${token}   `)).toBe(token);
  });

  it("should accept the scheme case-insensitively", () => {
    expect(extractBearerToken(`bearer ${token}`)).toBe(token);
  });

  it("should throw BadRequestError for non-Bearer schemes", () => {
    expect(() => extractBearerToken(`Basic ${token}`)).toThrow(
      BadRequestError,
    );
  });

  it("should throw BadRequestError when the header is missing", () => {
    expect(() => extractBearerToken(undefined)).toThrow(BadRequestError);
    expect(() => extractBearerToken("")).toThrow(BadRequestError);
    expect(() => extractBearerToken("   ")).toThrow(BadRequestError);
  });

  it("should throw BadRequestError when the token is empty", () => {
    expect(() => extractBearerToken("Bearer")).toThrow(BadRequestError);
    expect(() => extractBearerToken("Bearer    ")).toThrow(
      BadRequestError,
    );
  });

  it("should throw BadRequestError for malformed headers with extra parts", () => {
    expect(() => extractBearerToken(`Bearer ${token} extra`)).toThrow(
      BadRequestError,
    );
    expect(() => extractBearerToken(token)).toThrow(BadRequestError);
  });
});

describe("Request Bearer Token", () => {
  const token = "header.payload.signature";

  it("should return the token from the Authorization header", () => {
    const req = {
      get: (name: string) =>
        name.toLowerCase() === "authorization"
          ? `Bearer ${token}`
          : undefined,
    } as unknown as Request;

    expect(getBearerToken(req)).toBe(token);
  });

  it("should throw BadRequestError when the header is absent", () => {
    const req = {
      get: () => undefined,
    } as unknown as Request;

    expect(() => getBearerToken(req)).toThrow(BadRequestError);
  });
});

describe("Request API Key", () => {
  const key = "f271c81ff7084ee5b99a5091b42d486e";

  const makeRequest = (authorization: string | undefined) =>
    ({
      get: (name: string) =>
        name.toLowerCase() === "authorization"
          ? authorization
          : undefined,
    }) as unknown as Request;

  it("should extract the API key from the Authorization header", () => {
    expect(getAPIKey(makeRequest(`ApiKey ${key}`))).toBe(key);
  });

  it("should handle extra whitespace and scheme casing", () => {
    expect(
      getAPIKey(makeRequest(`  apikey    ${key}   `)),
    ).toBe(key);
  });

  it("should throw BadRequestError when the header is missing", () => {
    expect(() => getAPIKey(makeRequest(undefined))).toThrow(
      BadRequestError,
    );
    expect(() => getAPIKey(makeRequest(""))).toThrow(
      BadRequestError,
    );
  });

  it("should throw BadRequestError for non-ApiKey schemes", () => {
    expect(() => getAPIKey(makeRequest(`Bearer ${key}`))).toThrow(
      BadRequestError,
    );
  });

  it("should throw BadRequestError when the key is empty", () => {
    expect(() => getAPIKey(makeRequest("ApiKey"))).toThrow(
      BadRequestError,
    );
    expect(() => getAPIKey(makeRequest("ApiKey   "))).toThrow(
      BadRequestError,
    );
  });
});

describe("Refresh Token Generation", () => {
  it("should return a 64-character hex string", () => {
    const token = makeRefreshToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
  });

  it("should generate unique tokens", () => {
    const first = makeRefreshToken();
    const second = makeRefreshToken();
    expect(first).not.toBe(second);
  });
});

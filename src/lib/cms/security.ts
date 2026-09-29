import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";

const HASH_ITERATIONS = 100_000;
const KEY_LENGTH = 64;
const DIGEST = "sha512";

export const hashPassword = (password: string, salt = randomBytes(16).toString("hex")) => {
  const derivedKey = pbkdf2Sync(password, salt, HASH_ITERATIONS, KEY_LENGTH, DIGEST);
  return `${salt}:${derivedKey.toString("hex")}`;
};

export const verifyPassword = (password: string, storedHash: string) => {
  const [salt, expected] = storedHash.split(":");
  if (!salt || !expected) {
    return false;
  }

  const derivedKey = pbkdf2Sync(password, salt, HASH_ITERATIONS, KEY_LENGTH, DIGEST);
  return derivedKey.toString("hex") === expected;
};

export const hashOpaqueToken = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export const createPlainToken = (prefix: string) =>
  `${prefix}_${randomBytes(18).toString("hex")}`;

export const lastFour = (value: string) => value.slice(-4);

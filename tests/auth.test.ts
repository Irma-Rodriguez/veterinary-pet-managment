// Automated tests for the auth building blocks that don't need a database
// or a running server: input validation and the session token.
// Run with: npm test

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SignJWT } from "jose";
import { LoginSchema, RegisterSchema } from "../lib/definitions";
import { decrypt, encrypt } from "../lib/session-token";

process.env.SESSION_SECRET = "test-secret-that-is-at-least-32-characters";
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);
const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000);

describe("RegisterSchema", () => {
  const valid = {
    name: "Ana Pérez",
    email: "  Ana@Example.com ",
    password: "abc12345",
    confirmPassword: "abc12345",
  };

  it("accepts valid input and normalizes the email", () => {
    const result = RegisterSchema.safeParse(valid);
    assert.equal(result.success, true);
    assert.equal(result.data?.email, "ana@example.com");
  });

  it("rejects a weak password", () => {
    const result = RegisterSchema.safeParse({
      ...valid,
      password: "abcdefgh",
      confirmPassword: "abcdefgh",
    });
    assert.equal(result.success, false);
  });

  it("rejects passwords that don't match", () => {
    const result = RegisterSchema.safeParse({
      ...valid,
      confirmPassword: "abc123456",
    });
    assert.equal(result.success, false);
  });

  it("doesn't let the request choose a role", () => {
    const result = RegisterSchema.safeParse({ ...valid, role: "admin" });
    assert.equal(result.success, true);
    assert.equal("role" in (result.data ?? {}), false);
  });
});

describe("LoginSchema", () => {
  it("requires an email and a password", () => {
    assert.equal(
      LoginSchema.safeParse({ email: "", password: "" }).success,
      false,
    );
    assert.equal(
      LoginSchema.safeParse({ email: "a@b.com", password: "x" }).success,
      true,
    );
  });
});

describe("session token", () => {
  it("round-trips the user id and role", async () => {
    const token = await encrypt({
      userId: "user-1",
      role: "vet",
      expiresAt: inOneHour(),
    });
    assert.deepEqual(await decrypt(token), { userId: "user-1", role: "vet" });
  });

  it("rejects a missing or tampered token", async () => {
    assert.equal(await decrypt(undefined), null);
    const token = await encrypt({
      userId: "user-1",
      role: "owner",
      expiresAt: inOneHour(),
    });
    assert.equal(await decrypt(token.slice(0, -2) + "xx"), null);
  });

  it("rejects an expired token", async () => {
    const token = await encrypt({
      userId: "user-1",
      role: "owner",
      expiresAt: new Date(Date.now() - 1000),
    });
    assert.equal(await decrypt(token), null);
  });

  it("rejects a token signed with another secret", async () => {
    const token = await new SignJWT({ userId: "user-1", role: "admin" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(inOneHour())
      .sign(new TextEncoder().encode("another-secret-with-32-characters!!"));
    assert.equal(await decrypt(token), null);
  });

  it("rejects an empty user id or an unknown role", async () => {
    for (const claims of [
      { userId: "", role: "owner" },
      { userId: "   ", role: "owner" },
      { userId: "user-1", role: "superuser" },
    ]) {
      const token = await new SignJWT(claims)
        .setProtectedHeader({ alg: "HS256" })
        .setExpirationTime(inOneHour())
        .sign(key());
      assert.equal(await decrypt(token), null, JSON.stringify(claims));
    }
  });
});

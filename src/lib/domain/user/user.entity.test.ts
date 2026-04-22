// src/lib/domain/user/user.entity.test.ts
import { describe, it, expect } from "vitest";
import { User } from "./user.entity";

const makeUser = () =>
  new User(
    "user-id-1",
    "Alice",
    "alice",
    "alice@example.com",
    "hashed-password",
    "https://example.com/avatar.jpg",
    false,
  );

describe("User entity", () => {
  it("constructs with all fields", () => {
    const user = makeUser();
    expect(user.id).toBe("user-id-1");
    expect(user.name).toBe("Alice");
    expect(user.username).toBe("alice");
    expect(user.email).toBe("alice@example.com");
    expect(user.passwordHash).toBe("hashed-password");
    expect(user.avatarUrl).toBe("https://example.com/avatar.jpg");
    expect(user.isPrivate).toBe(false);
  });

  describe("toPublic()", () => {
    it("returns all public fields", () => {
      const user = makeUser();
      const pub = user.toPublic();
      expect(pub.id).toBe("user-id-1");
      expect(pub.name).toBe("Alice");
      expect(pub.username).toBe("alice");
      expect(pub.avatarUrl).toBe("https://example.com/avatar.jpg");
      expect(pub.isPrivate).toBe(false);
    });

    it("does not include passwordHash or email", () => {
      const user = makeUser();
      const pub = user.toPublic();
      expect("passwordHash" in pub).toBe(false);
      expect("email" in pub).toBe(false);
    });
  });

  describe("toUpdate()", () => {
    it("returns a new User instance (immutability)", () => {
      const user = makeUser();
      const updated = user.toUpdate({ name: "Bob" });
      expect(updated).not.toBe(user);
      expect(updated).toBeInstanceOf(User);
    });

    it("updates name when provided", () => {
      const user = makeUser();
      const updated = user.toUpdate({ name: "Bob" });
      expect(updated.name).toBe("Bob");
    });

    it("updates avatarUrl when provided", () => {
      const user = makeUser();
      const updated = user.toUpdate({ avatarUrl: "https://example.com/new.jpg" });
      expect(updated.avatarUrl).toBe("https://example.com/new.jpg");
    });

    it("updates isPrivate when provided", () => {
      const user = makeUser();
      const updated = user.toUpdate({ isPrivate: true });
      expect(updated.isPrivate).toBe(true);
    });

    it("preserves unchanged fields", () => {
      const user = makeUser();
      const updated = user.toUpdate({ name: "Bob" });
      expect(updated.id).toBe(user.id);
      expect(updated.username).toBe(user.username);
      expect(updated.email).toBe(user.email);
      expect(updated.passwordHash).toBe(user.passwordHash);
      expect(updated.avatarUrl).toBe(user.avatarUrl);
      expect(updated.isPrivate).toBe(user.isPrivate);
    });

    it("preserves all fields when called with empty object", () => {
      const user = makeUser();
      const updated = user.toUpdate({});
      expect(updated.name).toBe(user.name);
      expect(updated.avatarUrl).toBe(user.avatarUrl);
      expect(updated.isPrivate).toBe(user.isPrivate);
    });

    it("can set avatarUrl to null", () => {
      const user = makeUser();
      const updated = user.toUpdate({ avatarUrl: null });
      expect(updated.avatarUrl).toBeNull();
    });
  });
});

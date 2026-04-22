// src/lib/infra/database/repositories/user.repository.ts
import { type IDatabase } from "@/src/lib/infra/database/contracts/i-database";
import { type IUserRepository } from "@/src/lib/domain/user/contracts/i-user.repository";
import { User } from "@/src/lib/domain/user/user.entity";
import { prisma } from "@/src/lib/infra/database/prisma/client";

export class UserRepository implements IUserRepository {
  constructor(private readonly db: IDatabase<User>) {}

  findById(id: string): Promise<User | null> {
    return this.db.find(id);
  }

  findAll(): Promise<User[]> {
    return this.db.findAll();
  }

  create(user: User): Promise<User> {
    return this.db.create(user);
  }

  update(user: User): Promise<User> {
    return this.db.update(user);
  }

  delete(id: string): Promise<void> {
    return this.db.delete(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await prisma.user.findUnique({ where: { email } });
    return row ? this.toDomain(row) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const row = await prisma.user.findUnique({ where: { username } });
    return row ? this.toDomain(row) : null;
  }

  toDomain(row: {
    id: string;
    name: string;
    username: string;
    email: string;
    passwordHash: string;
    avatarUrl: string | null;
    isPrivate: boolean;
  }): User {
    return new User(
      row.id,
      row.name,
      row.username,
      row.email,
      row.passwordHash,
      row.avatarUrl,
      row.isPrivate,
    );
  }
}

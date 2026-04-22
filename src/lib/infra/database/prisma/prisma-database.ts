// lib/infra/database/prisma/prisma-database.ts
import { type IDatabase } from "../contracts/i-database";

type PrismaModel = {
  findUnique: (args: { where: { id: string } }) => Promise<unknown>;
  findMany: () => Promise<unknown[]>;
  create: (args: { data: unknown }) => Promise<unknown>;
  update: (args: { where: { id: string }; data: unknown }) => Promise<unknown>;
  delete: (args: { where: { id: string } }) => Promise<unknown>;
};

export class PrismaDatabase<T> implements IDatabase<T> {
  constructor(
    private readonly model: PrismaModel,
    private readonly toDomain: (row: unknown) => T,
    private readonly toPersistence: (entity: T) => Record<string, unknown>,
  ) {}

  async find(id: string): Promise<T | null> {
    const row = await this.model.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findAll(): Promise<T[]> {
    const rows = await this.model.findMany();
    return rows.map(this.toDomain);
  }

  async create(data: T): Promise<T> {
    const row = await this.model.create({ data: this.toPersistence(data) });
    return this.toDomain(row);
  }

  async update(data: T): Promise<T> {
    const persistence = this.toPersistence(data);
    const row = await this.model.update({
      where: { id: persistence["id"] as string },
      data: persistence,
    });
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    await this.model.delete({ where: { id } });
  }

  async softDelete(id: string): Promise<void> {
    await this.model.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}

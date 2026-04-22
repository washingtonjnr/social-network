// lib/infra/database/contracts/i-database.ts
export interface IDatabase<T> {
  find(id: string): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(data: T): Promise<T>;
  update(data: T): Promise<T>;
  delete(id: string): Promise<void>;
  softDelete(id: string): Promise<void>;
}

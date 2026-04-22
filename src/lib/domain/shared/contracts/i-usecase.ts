// lib/domain/shared/contracts/i-usecase.ts
export interface IUsecase<TOutput> {
  execute(input: unknown): Promise<TOutput>;
}

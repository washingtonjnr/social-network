// lib/domain/shared/action-result.ts
export interface ActionSuccess<T> {
  success: true;
  data: T;
}

export interface ActionFailure {
  success: false;
  error: string;
}

export type ActionResult<T> = ActionSuccess<T> | ActionFailure;

export const ok = <T>(data: T): ActionResult<T> => ({ success: true, data });
export const fail = (error: string | Error): ActionResult<never> => ({
  success: false,
  error: error instanceof Error ? error.message : error,
});

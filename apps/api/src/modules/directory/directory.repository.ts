export const DIRECTORY_REPOSITORY = Symbol('DIRECTORY_REPOSITORY');

export interface DirectoryRepository {
  findAll(status?: string): Promise<unknown[]>;
  suspend(id: string): Promise<unknown>;
  reactivate(id: string): Promise<unknown>;
  update(id: string, data: Record<string, unknown>): Promise<unknown>;
}

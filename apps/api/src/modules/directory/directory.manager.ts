import {
  Inject,
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { DIRECTORY_REPOSITORY } from './directory.repository.js';
import type { DirectoryRepository } from './directory.repository.js';

@Injectable()
export class DirectoryManager {
  constructor(
    @Inject(DIRECTORY_REPOSITORY)
    private readonly repository: DirectoryRepository,
  ) {}

  list(status?: string) {
    return this.repository.findAll(status);
  }

  suspend(id: string) {
    return this.repository.suspend(id);
  }

  reactivate(id: string) {
    return this.repository.reactivate(id);
  }

  correctDetails(id: string, data: Record<string, unknown>) {
    if (!data || Object.keys(data).length === 0) {
      throw new BadRequestException('No update data provided');
    }

    return this.repository.update(id, data);
  }
}

import { Injectable } from '@nestjs/common';
import { SearchRepository } from './search.repository.js';

@Injectable()
export class HistoryManager {
  constructor(private readonly repo: SearchRepository) {}
  record(deviceId: string, query: string) { return this.repo.saveRecent(deviceId, query.trim()); }
  list(deviceId: string) { return this.repo.listRecent(deviceId); }
  clear(deviceId: string, id?: string) { return this.repo.deleteRecent(deviceId, id); }
}

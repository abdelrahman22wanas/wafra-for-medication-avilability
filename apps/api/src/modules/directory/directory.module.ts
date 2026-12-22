import { Module } from '@nestjs/common';
import { DirectoryController } from './directory.controller.js';
import { DirectoryManager } from './directory.manager.js';
import { DIRECTORY_REPOSITORY } from './directory.repository.js';
import { PrismaDirectoryRepository } from './prisma-directory.repository.js';

@Module({
  controllers: [DirectoryController],
  providers: [
    DirectoryManager,
    PrismaDirectoryRepository,
    {
      provide: DIRECTORY_REPOSITORY,
      useExisting: PrismaDirectoryRepository,
    },
  ],
  exports: [DirectoryManager],
})
export class DirectoryModule {}

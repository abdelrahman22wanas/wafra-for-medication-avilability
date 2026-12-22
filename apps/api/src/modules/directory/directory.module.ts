import { Module } from '@nestjs/common';
import { OpeningHoursModule } from '../opening-hours/opening-hours.module.js';
import { VerificationModule } from '../verification/verification.module.js';
import { DirectoryController, PublicDirectoryController } from './directory.controller.js';
import { DirectoryManager } from './directory.manager.js';
import { DIRECTORY_REPOSITORY } from './directory.repository.js';
import { PrismaDirectoryRepository } from './prisma-directory.repository.js';

/** S3 Pharmacy Directory (owner M3). */
@Module({
  imports: [VerificationModule, OpeningHoursModule],
  controllers: [DirectoryController, PublicDirectoryController],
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

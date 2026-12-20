import { Module } from '@nestjs/common';
import { DirectoryController } from './directory.controller.js';
import { DirectoryManager } from './directory.manager.js';

@Module({
  controllers: [DirectoryController],
  providers: [DirectoryManager],
  exports: [DirectoryManager],
})
export class DirectoryModule {}

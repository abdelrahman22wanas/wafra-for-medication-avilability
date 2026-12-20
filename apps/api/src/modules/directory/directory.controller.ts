import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { DirectoryManager } from './directory.manager.js';

@Controller('admin/directory')
export class DirectoryController {
  constructor(private readonly manager: DirectoryManager) {}

  @Get()
  list(@Query('status') status?: string) {
    return this.manager.list(status);
  }

  @Post(':id/suspend')
  suspend(@Param('id') id: string) {
    return this.manager.suspend(id);
  }

  @Post(':id/reactivate')
  reactivate(@Param('id') id: string) {
    return this.manager.reactivate(id);
  }

  @Patch(':id')
  correctDetails(
    @Param('id') id: string,
    @Body() data: Record<string, unknown>,
  ) {
    return this.manager.correctDetails(id, data);
  }
}

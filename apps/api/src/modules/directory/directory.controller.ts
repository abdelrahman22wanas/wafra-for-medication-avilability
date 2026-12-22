import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { type AuthUser, CurrentUser, Roles } from '../../common/auth.js';
import { pharmacyFields } from '../../common/pharmacy-fields.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { DirectoryManager } from './directory.manager.js';

const statusQuery = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional();
const suspendBody = z.object({ reason: z.string().trim().min(5, 'Give a short reason the pharmacist can act on.').max(500) });
const correctBody = pharmacyFields.partial().strict();
const listedQuery = z.object({
  q: z.string().trim().max(80).optional(),
  area: z.string().regex(/^[A-Z_]{2,30}$/).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

/** DirectoryController from PM2 S3 (UC13): health authority admins only. */
@ApiTags('directory')
@Roles('ADMIN')
@Controller('admin/directory')
export class DirectoryController {
  constructor(private readonly manager: DirectoryManager) {}

  @Get()
  list(@Query('status', new ZodPipe(statusQuery)) status: z.infer<typeof statusQuery>) {
    return this.manager.list(status);
  }

  @Post(':id/suspend')
  @HttpCode(200)
  suspend(@Param('id') id: string, @CurrentUser() admin: AuthUser, @Body(new ZodPipe(suspendBody)) { reason }: z.infer<typeof suspendBody>) {
    return this.manager.suspend(id, admin.id, reason);
  }

  @Post(':id/reactivate')
  @HttpCode(200)
  reactivate(@Param('id') id: string, @CurrentUser() admin: AuthUser) {
    return this.manager.reactivate(id, admin.id);
  }

  @Patch(':id')
  correctDetails(@Param('id') id: string, @Body(new ZodPipe(correctBody)) data: z.infer<typeof correctBody>) {
    return this.manager.correctDetails(id, data);
  }
}

/** For anyone who is signed in. */
@ApiTags('directory')
@Controller('directory')
export class PublicDirectoryController {
  constructor(private readonly manager: DirectoryManager) {}

  @Get('wafra')
  onWafra() {
    return this.manager.onWafra();
  }

  @Get('listed')
  listed(@Query(new ZodPipe(listedQuery)) query: z.infer<typeof listedQuery>) {
    return this.manager.listed(query);
  }
}

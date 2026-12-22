import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { type AuthUser, CurrentUser, Roles } from '../../common/auth.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { ApprovalManager } from './approval.manager.js';
import { type LicenseFile, RegistrationManager } from './registration.manager.js';

const LICENSE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_LICENSE_BYTES = 3 * 1024 * 1024;

const registerBody = z.object({
  name: z.string().trim().min(2).max(80),
  licenseNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{4,30}$/, 'Letters, digits and dashes, 4 to 30 characters.'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{8,16}$/, 'Enter the pharmacy phone number.'),
  address: z.string().trim().min(5).max(200),
  district: z.string().trim().min(2).max(60),
  // Matrouh governorate around El Alamein; catches swapped or mistyped coordinates.
  latitude: z.coerce.number().min(30.3).max(31.4),
  longitude: z.coerce.number().min(27.5).max(30),
});

const rejectBody = z.object({
  reason: z.string().trim().min(5, 'Give a short reason the pharmacist can act on.').max(500),
});

const statusQuery = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional();

/** VerificationController from PM2 S2 (UC12). */
@ApiTags('verification')
@Controller()
export class VerificationController {
  constructor(
    private readonly registrations: RegistrationManager,
    private readonly approvals: ApprovalManager,
  ) {}

  @Roles('PHARMACIST')
  @Post('pharmacies/register')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('license', {
      limits: { fileSize: MAX_LICENSE_BYTES },
      fileFilter: (_req, file, cb) => cb(null, LICENSE_TYPES.includes(file.mimetype)),
    }),
  )
  register(
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(registerBody)) body: z.infer<typeof registerBody>,
    @UploadedFile() file: LicenseFile | undefined,
  ) {
    return this.registrations.register(user.id, body, file);
  }

  @Roles('PHARMACIST')
  @Get('pharmacies/me/status')
  myStatus(@CurrentUser() user: AuthUser) {
    return this.registrations.statusForOwner(user.id);
  }

  @Roles('ADMIN')
  @Get('admin/pharmacies')
  list(@Query('status', new ZodPipe(statusQuery)) status: z.infer<typeof statusQuery>) {
    return this.approvals.list(status);
  }

  @Roles('ADMIN')
  @Get('admin/pharmacies/:id/license')
  async license(@Param('id') id: string, @Res({ passthrough: true }) res: Response) {
    const file = await this.approvals.licenseFile(id);
    res.set({
      'Content-Type': file.type,
      'Content-Disposition': `inline; filename="${encodeURIComponent(file.name)}"`,
    });
    return new StreamableFile(file.data);
  }

  @Roles('ADMIN')
  @Post('admin/pharmacies/:id/approve')
  @HttpCode(200)
  approve(@Param('id') id: string, @CurrentUser() admin: AuthUser) {
    return this.approvals.approve(id, admin.id);
  }

  @Roles('ADMIN')
  @Post('admin/pharmacies/:id/reject')
  @HttpCode(200)
  reject(
    @Param('id') id: string,
    @CurrentUser() admin: AuthUser,
    @Body(new ZodPipe(rejectBody)) body: z.infer<typeof rejectBody>,
  ) {
    return this.approvals.reject(id, admin.id, body.reason);
  }
}

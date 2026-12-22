import { BadRequestException, Body, Controller, Get, Headers, Param, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { CurrentPharmacy, ApprovedPharmacyGuard } from '../verification/approved-pharmacy.guard.js';
import { CurrentUser, Roles, type AuthUser } from '../../common/auth.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { ReportInbox, ReportRecorder } from './report.service.js';

const reportBody = z.object({
  stockRecordId: z.string().min(1).max(128),
  reason: z.enum(['NOT_THERE', 'WRONG_ITEM', 'CLOSED']),
  note: z.string().trim().max(200).optional(),
});
const recordsQuery = z.object({ productId: z.string({ error: 'productId is required.' }).min(1).max(128) });
const resolveBody = z.object({ status: z.enum(['IN_STOCK', 'LOW', 'OUT']).optional() });

@Controller('reports')
export class ReportController {
  constructor(private readonly recorder: ReportRecorder, private readonly inbox: ReportInbox) {}
  /** The pharmacies that have a record for this medicine. */
  @Roles('PATIENT')
  @Get('records')
  records(@Query(new ZodPipe(recordsQuery)) { productId }: z.infer<typeof recordsQuery>) {
    return this.inbox.listRecords(productId);
  }
  @Roles('PATIENT')
  @Post()
  submit(@Headers('x-device-id') deviceId: string | undefined, @Body(new ZodPipe(reportBody)) body: z.infer<typeof reportBody>) {
    if (!deviceId || !/^[a-zA-Z0-9_-]{16,128}$/.test(deviceId)) {
      throw new BadRequestException({ code: 'DEVICE_ID_REQUIRED', message: 'A valid anonymous device ID is required.' });
    }
    return this.recorder.submit({ ...body, deviceId, note: body.note || undefined });
  }
}
@Controller('pharmacy/reports')
@Roles('PHARMACIST')
@UseGuards(ApprovedPharmacyGuard)
export class PharmacyReportController {
  constructor(private readonly inbox: ReportInbox) {}
  @Get() list(@CurrentPharmacy() pharmacy: { id: string }) { return this.inbox.list(pharmacy.id); }
  @Post(':id/resolve')
  resolve(@Param('id') id: string, @CurrentPharmacy() pharmacy: { id: string }, @CurrentUser() user: AuthUser, @Body(new ZodPipe(resolveBody)) body: z.infer<typeof resolveBody>) {
    return this.inbox.resolve(id, pharmacy.id, user.id, body.status);
  }
}

import { BadRequestException, Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { Roles } from '../../common/auth.js';
import { cairoDayStart } from '../../common/cairo.js';
import { InsightsRepository } from './insights.repository.js';
import { toCsv } from './csv.js';
const date = z.string().date();
@Controller('admin/insights')
@Roles('ADMIN')
export class InsightsController {
  constructor(private readonly data: InsightsRepository) {}
  @Get()
  dashboard(@Query('district') district?: string, @Query('from') from?: string, @Query('to') to?: string) {
    const parsedFrom = from === undefined || from === '' ? undefined : date.safeParse(from);
    const parsedTo = to === undefined || to === '' ? undefined : date.safeParse(to);
    if (parsedFrom && !parsedFrom.success) throw new BadRequestException({ code: 'INVALID_FROM_DATE', message: 'from must be an ISO date (YYYY-MM-DD).' });
    if (parsedTo && !parsedTo.success) throw new BadRequestException({ code: 'INVALID_TO_DATE', message: 'to must be an ISO date (YYYY-MM-DD).' });
    const end = parsedTo?.success ? new Date(cairoDayStart(parsedTo.data, 1).getTime() - 1) : new Date();
    const start = parsedFrom?.success ? cairoDayStart(parsedFrom.data) : new Date(end.getTime() - 30 * 86400000);
    if (start > end) throw new BadRequestException({ code: 'INVALID_DATE_RANGE', message: 'from must be on or before to.' });
    return this.data.aggregate(start, end, district?.trim() || undefined);
  }
  @Get('export.csv')
  async export(@Query('district') district: string | undefined, @Query('from') from: string | undefined, @Query('to') to: string | undefined, @Res() res: Response) {
    const data = await this.dashboard(district, from, to);
    const rows = [['reason','count'], ...data.byReason.map(x => [x.reason, String(x.count)])];
    res.setHeader('Content-Type','text/csv; charset=utf-8');
    res.setHeader('Content-Disposition','attachment; filename="wafra-shortage-insights.csv"');
    res.send(toCsv(rows));
  }
}

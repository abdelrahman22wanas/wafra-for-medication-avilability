import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { Roles } from '../../common/auth.js';
import { InsightsRepository } from './insights.repository.js';
const date = z.string().date();
@Controller('admin/insights')
@Roles('ADMIN')
export class InsightsController {
  constructor(private readonly data: InsightsRepository) {}
  @Get()
  dashboard(@Query('district') district?: string, @Query('from') from?: string, @Query('to') to?: string) {
    const parsedFrom = date.safeParse(from), parsedTo = date.safeParse(to);
    const end = parsedTo.success ? new Date(parsedTo.data + 'T23:59:59.999Z') : new Date();
    const start = parsedFrom.success ? new Date(parsedFrom.data + 'T00:00:00.000Z') : new Date(end.getTime() - 30 * 86400000);
    if (start > end) throw new Error('from must be before to');
    return this.data.aggregate(start, end, district);
  }
  @Get('export.csv')
  async export(@Query('district') district: string | undefined, @Query('from') from: string | undefined, @Query('to') to: string | undefined, @Res() res: Response) {
    const data = await this.dashboard(district, from, to);
    const rows = [['reason','count'], ...data.byReason.map(x => [x.reason, String(x.count)])];
    const csv = rows.map(row => row.map(v => '"' + v.replaceAll('"','""') + '"').join(',')).join('\r\n');
    res.setHeader('Content-Type','text/csv; charset=utf-8');
    res.setHeader('Content-Disposition','attachment; filename="wafra-shortage-insights.csv"');
    res.send('\uFEFF' + csv);
  }
}

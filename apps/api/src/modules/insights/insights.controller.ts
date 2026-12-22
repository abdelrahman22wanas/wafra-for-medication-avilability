import { BadRequestException, Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { Roles } from '../../common/auth.js';
import { cairoDayStart } from '../../common/cairo.js';
import { DashboardProvider, MonthlyExporter } from './dashboard.provider.js';

const date = z.string().date();
@Controller('admin/insights')
@Roles('ADMIN')
export class InsightsController {
  constructor(private readonly provider: DashboardProvider, private readonly exporter: MonthlyExporter) {}

  @Get()
  dashboard(@Query('district') district?: string, @Query('from') from?: string, @Query('to') to?: string) {
    const { start, end } = period(from, to);
    return this.provider.dashboard(start, end, district?.trim() || undefined);
  }

  @Get('export.csv')
  async export(@Res() res: Response, @Query('district') district?: string, @Query('from') from?: string, @Query('to') to?: string) {
    const { start, end } = period(from, to);
    const csv = await this.exporter.csv(start, end, district?.trim() || undefined);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="wafra-shortage-insights.csv"');
    res.send(csv);
  }
}

/** Whole days in Egypt; the last 30 days when nothing is chosen. */
function period(from?: string, to?: string) {
  const parsedFrom = from ? date.safeParse(from) : undefined;
  const parsedTo = to ? date.safeParse(to) : undefined;
  if (parsedFrom && !parsedFrom.success) throw new BadRequestException({ code: 'INVALID_FROM_DATE', message: 'from must be an ISO date (YYYY-MM-DD).' });
  if (parsedTo && !parsedTo.success) throw new BadRequestException({ code: 'INVALID_TO_DATE', message: 'to must be an ISO date (YYYY-MM-DD).' });
  const end = parsedTo?.success ? new Date(cairoDayStart(parsedTo.data, 1).getTime() - 1) : new Date();
  const start = parsedFrom?.success ? cairoDayStart(parsedFrom.data) : new Date(end.getTime() - 30 * 86400000);
  if (start > end) throw new BadRequestException({ code: 'INVALID_DATE_RANGE', message: 'from must be on or before to.' });
  return { start, end };
}

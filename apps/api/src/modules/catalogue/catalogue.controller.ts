import { BadRequestException, Body, Controller, Get, HttpCode, Param, Post, Put, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { type AuthUser, CurrentUser, Roles } from '../../common/auth.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CatalogueService } from './catalogue.service.js';
import { DatasetImporter } from './dataset-importer.js';
import { IndexBuilder } from './index-builder.js';
import { OverrideManager } from './override-manager.js';
import { PrescriptionManager } from './prescription-manager.js';
import { QualityReporter } from './quality-reporter.js';

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 10_000;

const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  missing: z.enum(['price', 'strength', 'form', 'ingredients', 'prescription']).optional(),
  page: z.coerce.number().int().min(1).max(5000).default(1),
});
const prescriptionBody = z.object({ requiresPrescription: z.boolean().nullable() });
const equivalenceQuery = z.object({ productId: z.string().min(1).max(128) });
const id = z.string().min(1).max(128);
const equivalenceBody = z.object({ productId: id, targetProductId: id, reason: z.string().trim().max(300).optional() });

/** CatalogueController from PM2 S4 (UC5, UC16). */
@ApiTags('catalogue')
@Controller()
export class CatalogueController {
  private readonly importer = new DatasetImporter();

  constructor(
    private readonly catalogue: CatalogueService,
    private readonly index: IndexBuilder,
    private readonly overrides: OverrideManager,
    private readonly prescriptions: PrescriptionManager,
    private readonly quality: QualityReporter,
  ) {}

  @Get('medicines/:id/alternatives')
  alternatives(@Param('id') productId: string) {
    return this.overrides.alternatives(productId);
  }

  @Roles('ADMIN')
  @Get('admin/catalogue')
  list(@Query(new ZodPipe(listQuery)) query: z.infer<typeof listQuery>) {
    return this.catalogue.listForAdmin(query);
  }

  @Roles('ADMIN')
  @Post('admin/catalogue/import')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_BYTES } }))
  importCsv(@CurrentUser() admin: AuthUser, @UploadedFile() file: { buffer: Buffer; originalname: string } | undefined) {
    if (!file) throw new BadRequestException({ code: 'FILE_REQUIRED', message: 'Attach a CSV file, up to 2 MB.' });
    let report;
    try {
      report = this.importer.importCsv(new TextDecoder('utf-8', { fatal: true }).decode(file.buffer));
    } catch (e) {
      // A TypeError comes from the decoder: Excel's plain "CSV" loses Arabic letters.
      const message = e instanceof TypeError ? 'Save the file as "CSV UTF-8" and try again.' : (e as Error).message;
      throw new BadRequestException({ code: e instanceof TypeError ? 'NOT_UTF8' : 'BAD_CSV', message });
    }
    if (report.totalRows > MAX_ROWS) throw new BadRequestException({ code: 'TOO_MANY_ROWS', message: `A file can have up to ${MAX_ROWS} rows.` });
    // Multer reads the name as Latin-1.
    return this.index.save(report, Buffer.from(file.originalname, 'latin1').toString('utf8').slice(0, 200), admin.id);
  }

  @Roles('ADMIN')
  @Get('admin/catalogue/imports')
  imports() {
    return this.catalogue.listImports();
  }

  @Roles('ADMIN')
  @Get('admin/catalogue/quality')
  qualityReport() {
    return this.quality.report();
  }

  @Roles('ADMIN')
  @Put('admin/catalogue/:id/prescription')
  updatePrescription(
    @Param('id') productId: string,
    @CurrentUser() admin: AuthUser,
    @Body(new ZodPipe(prescriptionBody)) body: z.infer<typeof prescriptionBody>,
  ) {
    return this.prescriptions.update(productId, body.requiresPrescription, admin.id);
  }

  @Roles('ADMIN')
  @Get('admin/catalogue/:id/changes')
  changes(@Param('id') productId: string) {
    return this.catalogue.listChanges(productId);
  }

  @Roles('ADMIN')
  @Get('admin/equivalences')
  equivalences(@Query(new ZodPipe(equivalenceQuery)) { productId }: z.infer<typeof equivalenceQuery>) {
    return this.overrides.review(productId);
  }

  @Roles('ADMIN')
  @Get('admin/equivalences/recent')
  recentDecisions() {
    return this.overrides.recent();
  }

  @Roles('ADMIN')
  @Post('admin/equivalences/confirm')
  @HttpCode(200)
  confirmEquivalence(@CurrentUser() admin: AuthUser, @Body(new ZodPipe(equivalenceBody)) b: z.infer<typeof equivalenceBody>) {
    return this.overrides.decide(b.productId, b.targetProductId, 'CONFIRM', b.reason || null, admin.id);
  }

  @Roles('ADMIN')
  @Post('admin/equivalences/exclude')
  @HttpCode(200)
  excludeEquivalence(@CurrentUser() admin: AuthUser, @Body(new ZodPipe(equivalenceBody)) b: z.infer<typeof equivalenceBody>) {
    return this.overrides.decide(b.productId, b.targetProductId, 'EXCLUDE', b.reason || null, admin.id);
  }
}

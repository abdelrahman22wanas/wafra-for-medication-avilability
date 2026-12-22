import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

export const StockStatusSchema = z.enum(['IN_STOCK', 'LOW', 'OUT']);
export type StockStatusValue = z.infer<typeof StockStatusSchema>;

export const SetStatusSchema = z.object({ status: StockStatusSchema });

export const SyncSchema = z.object({
  updates: z
    .array(
      z.object({
        productId: z.string().min(1),
        status: StockStatusSchema,
        clientTimestamp: z.coerce.date(),
      }),
    )
    .max(200),
});

export const CreateAlertSchema = z.object({
  productId: z.string().min(1),
  radiusKm: z.number().int().min(1).max(50).default(5),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export const UpdateAlertSchema = z.object({
  radiusKm: z.number().int().min(1).max(50),
});

export function parseOrThrow<T>(schema: z.ZodType<T>, body: unknown): T {
  const r = schema.safeParse(body);
  if (!r.success) {
    throw new BadRequestException({
      code: 'VALIDATION_FAILED',
      message: 'Some fields are not valid.',
      fields: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  return r.data;
}

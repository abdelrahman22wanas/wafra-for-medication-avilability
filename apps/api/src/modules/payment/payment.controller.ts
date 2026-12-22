import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { type AuthUser, CurrentUser, Roles } from '../../common/auth.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { ApprovedPharmacyGuard, CurrentPharmacy } from '../verification/approved-pharmacy.guard.js';
import { OrderManager } from './order.manager.js';

const reserveBody = z.object({ stockRecordId: z.string().min(1).max(128), quantity: z.number().int().min(1).max(3) });
const statusBody = z.object({ status: z.enum(['READY', 'COLLECTED', 'CANCELLED']) });

@ApiTags('orders')
@Controller('orders')
@Roles('PATIENT')
export class PaymentController {
  constructor(private readonly orders: OrderManager) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.orders.listForPatient(user.id);
  }

  @Get(':id')
  receipt(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.receipt(user.id, id);
  }

  @Post()
  reserve(@CurrentUser() user: AuthUser, @Body(new ZodPipe(reserveBody)) body: z.infer<typeof reserveBody>) {
    return this.orders.reserve(user.id, body.stockRecordId, body.quantity);
  }

  @Post(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.cancel(user.id, id);
  }
}

@ApiTags('orders')
@Controller('pharmacy/orders')
@Roles('PHARMACIST')
@UseGuards(ApprovedPharmacyGuard)
export class PharmacyOrderController {
  constructor(private readonly orders: OrderManager) {}

  @Get()
  list(@CurrentPharmacy() pharmacy: { id: string }) {
    return this.orders.listForPharmacy(pharmacy.id);
  }

  @Patch(':id')
  setStatus(@CurrentPharmacy() pharmacy: { id: string }, @Param('id') id: string, @Body(new ZodPipe(statusBody)) body: z.infer<typeof statusBody>) {
    return this.orders.setStatus(pharmacy.id, id, body.status);
  }
}

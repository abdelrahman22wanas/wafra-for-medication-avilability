import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { type AuthUser, CurrentUser, Roles } from '../../common/auth.js';
import { RestockAlertManager } from './restock-alert.manager.js';
import { CreateAlertSchema, UpdateAlertSchema, parseOrThrow } from './stock.schemas.js';

@ApiTags('alerts')
@Controller()
@Roles('PATIENT')
export class AlertsController {
  constructor(private readonly alerts: RestockAlertManager) {}

  @Post('alerts')
  create(@CurrentUser() u: AuthUser, @Body() body: unknown) {
    return this.alerts.create(u.id, parseOrThrow(CreateAlertSchema, body));
  }

  /** The medicine a patient is about to follow. */
  @Get('alerts/medicine/:productId')
  medicine(@Param('productId') productId: string) {
    return this.alerts.product(productId);
  }

  @Get('alerts')
  list(@CurrentUser() u: AuthUser) {
    return this.alerts.list(u.id);
  }

  @Patch('alerts/:id')
  update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    return this.alerts.update(id, u.id, parseOrThrow(UpdateAlertSchema, body).radiusKm);
  }

  @Delete('alerts/:id')
  @HttpCode(204)
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.alerts.remove(id, u.id);
  }

  @Get('notifications')
  notifications(@CurrentUser() u: AuthUser) {
    return this.alerts.notifications(u.id);
  }
}

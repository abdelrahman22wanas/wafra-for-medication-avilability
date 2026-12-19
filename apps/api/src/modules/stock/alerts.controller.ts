import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles, type SessionUser } from '../account/auth';
import { RestockAlertManager } from './restock-alert.manager';
import { CreateAlertSchema, UpdateAlertSchema, parseOrThrow } from './stock.schemas';

@ApiTags('alerts')
@Controller()
@Roles('PATIENT')
export class AlertsController {
  constructor(private readonly alerts: RestockAlertManager) {}

  @Post('alerts')
  create(@CurrentUser() u: SessionUser, @Body() body: unknown) {
    return this.alerts.create(u.id, parseOrThrow(CreateAlertSchema, body));
  }

  @Get('alerts')
  list(@CurrentUser() u: SessionUser) {
    return this.alerts.list(u.id);
  }

  @Patch('alerts/:id')
  update(@CurrentUser() u: SessionUser, @Param('id') id: string, @Body() body: unknown) {
    return this.alerts.update(id, u.id, parseOrThrow(UpdateAlertSchema, body).radiusKm);
  }

  @Delete('alerts/:id')
  @HttpCode(204)
  remove(@CurrentUser() u: SessionUser, @Param('id') id: string) {
    return this.alerts.remove(id, u.id);
  }

  @Get('notifications')
  notifications(@CurrentUser() u: SessionUser) {
    return this.alerts.notifications(u.id);
  }
}

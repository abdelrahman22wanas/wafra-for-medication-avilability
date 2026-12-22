import { Body, Controller, Delete, Get, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles, type AuthUser } from '../../common/auth.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { SavedItemManager } from './saved-item.manager.js';
const itemBody = z.object({ id: z.string().min(1).max(128) });
@Controller('saved')
@Roles('PATIENT')
export class SavedItemController {
  constructor(private readonly saved: SavedItemManager) {}
  @Get() list(@CurrentUser() user: AuthUser) { return this.saved.list(user.id); }
  @Post('medicines') saveMedicine(@CurrentUser() user: AuthUser, @Body(new ZodPipe(itemBody)) body: z.infer<typeof itemBody>) { return this.saved.saveMedicine(user.id, body.id); }
  @Delete('medicines') removeMedicine(@CurrentUser() user: AuthUser, @Body(new ZodPipe(itemBody)) body: z.infer<typeof itemBody>) { return this.saved.removeMedicine(user.id, body.id); }
  @Post('pharmacies') savePharmacy(@CurrentUser() user: AuthUser, @Body(new ZodPipe(itemBody)) body: z.infer<typeof itemBody>) { return this.saved.savePharmacy(user.id, body.id); }
  @Delete('pharmacies') removePharmacy(@CurrentUser() user: AuthUser, @Body(new ZodPipe(itemBody)) body: z.infer<typeof itemBody>) { return this.saved.removePharmacy(user.id, body.id); }
}

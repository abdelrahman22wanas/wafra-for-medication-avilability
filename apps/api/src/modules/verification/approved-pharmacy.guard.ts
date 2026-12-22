import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthedRequest } from '../../common/auth.js';
import { VerificationService } from './verification.service.js';

type PharmacyRequest = AuthedRequest & { pharmacy?: { id: string; name: string } };

/**
 * For pharmacist routes that change data (stock, hours, orders).
 * Lets the request through only if the signed-in pharmacist's pharmacy is APPROVED.
 *
 *   @Roles('PHARMACIST')
 *   @UseGuards(ApprovedPharmacyGuard)
 *   @Post('stock') update(@CurrentPharmacy() pharmacy: { id: string; name: string }) { ... }
 */
@Injectable()
export class ApprovedPharmacyGuard implements CanActivate {
  constructor(private readonly verification: VerificationService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<PharmacyRequest>();
    const user = req.user;
    const pharmacy = user?.role === 'PHARMACIST' ? await this.verification.findForOwner(user.id) : null;
    if (!pharmacy || pharmacy.status !== 'APPROVED') {
      throw new ForbiddenException({
        code: 'PHARMACY_NOT_APPROVED',
        message: 'Your pharmacy must be approved before you can do this.',
      });
    }
    req.pharmacy = { id: pharmacy.id, name: pharmacy.name };
    return true;
  }
}

export const CurrentPharmacy = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<PharmacyRequest>().pharmacy,
);

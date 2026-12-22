import { BadRequestException, createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Anonymous device ID sent by the web app in the x-device-id header (NFR4). */
export const DeviceId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const id = ctx.switchToHttp().getRequest().headers['x-device-id'];
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
    throw new BadRequestException('Missing or invalid x-device-id header');
  }
  return id;
});

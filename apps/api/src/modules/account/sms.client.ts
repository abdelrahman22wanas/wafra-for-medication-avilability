import { Injectable, Logger } from '@nestjs/common';
import { config } from '../../common/config.js';
import { maskPhone } from './phone.js';

/**
 * Sends the one-time code. In dev mode (SMS_MODE=dev, the default) nothing is sent:
 * the code is logged and returned to the caller so the demo works without an SMS gateway.
 */
@Injectable()
export class SmsClient {
  private readonly log = new Logger(SmsClient.name);

  /** Returns the code when it was not really sent (dev mode), otherwise undefined. */
  async sendCode(phone: string, code: string): Promise<string | undefined> {
    if (config.smsMode === 'dev') {
      this.log.log(`[dev SMS] code for ${maskPhone(phone)}: ${code}`);
      return code;
    }
    // A real gateway (e.g. Twilio, Vonage) plugs in here.
    throw new Error(`SMS_MODE "${config.smsMode}" is not implemented`);
  }
}

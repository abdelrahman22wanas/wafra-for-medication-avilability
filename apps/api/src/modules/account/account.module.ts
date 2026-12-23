import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AccountController } from './account.controller.js';
import { AccountManager } from './account.manager.js';
import { AdminLoginLimiter } from './admin-login.limiter.js';
import { AuthGuard } from './auth.guard.js';
import { OtpManager } from './otp.manager.js';
import { PolicyProvider } from './policy.provider.js';
import { PreferenceManager } from './preference.manager.js';
import { SessionManager } from './session.manager.js';
import { SmsClient } from './sms.client.js';
import { UserRepository } from './user.repository.js';

/** S1 Account Management (owner M1). Also registers the global AuthGuard. */
@Module({
  imports: [JwtModule.register({})],
  controllers: [AccountController],
  providers: [
    OtpManager,
    SmsClient,
    SessionManager,
    AccountManager,
    PreferenceManager,
    UserRepository,
    AdminLoginLimiter,
    PolicyProvider,
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [AccountManager],
})
export class AccountModule {}

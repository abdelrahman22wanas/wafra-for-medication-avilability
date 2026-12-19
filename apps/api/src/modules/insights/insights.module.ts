import { Module } from '@nestjs/common';
import { InsightsController } from './insights.controller.js';
import { InsightsRepository } from './insights.repository.js';
@Module({ controllers: [InsightsController], providers: [InsightsRepository] })
export class InsightsModule {}

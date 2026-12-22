import { Module } from '@nestjs/common';
import { StockModule } from '../stock/stock.module.js';
import { DashboardProvider, MonthlyExporter } from './dashboard.provider.js';
import { InsightsController } from './insights.controller.js';
import { InsightsRepository } from './insights.repository.js';

@Module({ imports: [StockModule], controllers: [InsightsController], providers: [InsightsRepository, DashboardProvider, MonthlyExporter] })
export class InsightsModule {}

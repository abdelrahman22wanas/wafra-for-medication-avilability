import { Controller, Get, Param } from '@nestjs/common';
import { InformationService } from './information.service.js';

@Controller('medicines')
export class InformationController {
  constructor(private readonly info: InformationService) {}

  // NOTE: 'medicines/common' lives in SearchController; Nest matches static routes
  // declared in earlier-registered controllers first, so register SearchModule before this one.
  @Get(':id')
  details(@Param('id') id: string) { return this.info.getDetails(id); }
}

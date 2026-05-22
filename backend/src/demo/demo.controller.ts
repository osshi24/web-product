import { Controller, Post, Body } from '@nestjs/common';
import { DemoService } from './demo.service';
import { ClassifyDemoDto } from './dto/classify-demo.dto';

@Controller('demo')
export class DemoController {
  constructor(private readonly demoService: DemoService) {}

  @Post('classify')
  async classifyComments(@Body() dto: ClassifyDemoDto) {
    return this.demoService.classifyComments(dto);
  }
}

import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { DemoService } from './demo.service';
import { DemoController } from './demo.controller';

@Module({
  imports: [HttpModule],
  providers: [DemoService],
  controllers: [DemoController],
})
export class DemoModule {}

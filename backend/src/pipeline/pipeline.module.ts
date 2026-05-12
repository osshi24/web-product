import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PipelineService } from './pipeline.service';

@Module({
  imports: [HttpModule],
  providers: [PipelineService],
  exports: [PipelineService],
})
export class PipelineModule {}

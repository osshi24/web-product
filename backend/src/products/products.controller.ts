import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { PipelineService } from '../pipeline/pipeline.service';
import { QueryProductsDto } from './dto/query-products.dto';
import { AnalyzeProductDto } from './dto/analyze-product.dto';

@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly pipelineService: PipelineService,
  ) {}

  @Get()
  async findAll(@Query() query: QueryProductsDto) {
    return this.productsService.findAll(query);
  }

  @Post('analyze')
  async analyze(@Body() dto: AnalyzeProductDto) {
    const result = await this.productsService.createOrFind(dto);

    if (result.isNew) {
      await this.pipelineService.startAnalysis(result.id, {
        name: dto.name,
        brand: dto.brand,
        claimedBenefits: dto.claimedBenefits,
      });
    }

    return { product_id: result.id, status: result.status };
  }

  @Get(':id/status')
  async getStatus(@Param('id') id: string) {
    return this.pipelineService.getStatus(id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }
}

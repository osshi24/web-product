import { Controller, Get, Param, Query } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

@Controller('products')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get(':id/reviews')
  async findByProduct(
    @Param('id') id: string,
    @Query('sentiment') sentiment?: string,
    @Query('source') source?: string,
    @Query('benefit') benefit?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reviewsService.findByProduct(id, {
      sentiment,
      source,
      benefit,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }
}

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Review, ReviewDocument } from './schemas/review.schema';

export interface FindReviewsParams {
  sentiment?: string;
  source?: string;
  benefit?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedReviews {
  data: ReviewDocument[];
  total: number;
  page: number;
  limit: number;
}

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private readonly reviewModel: Model<ReviewDocument>,
  ) {}

  async findByProduct(
    productId: string,
    params: FindReviewsParams = {},
  ): Promise<PaginatedReviews> {
    const { sentiment, source, benefit, page = 1, limit = 20 } = params;

    const filter: Record<string, unknown> = { productId };

    if (sentiment) {
      filter['sentiment'] = sentiment;
    }
    if (source) {
      filter['source'] = source;
    }
    if (benefit) {
      filter['relevantBenefits'] = { $in: [benefit] };
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.reviewModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.reviewModel.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit };
  }
}

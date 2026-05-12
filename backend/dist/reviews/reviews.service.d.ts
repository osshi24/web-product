import { Model } from 'mongoose';
import { ReviewDocument } from './schemas/review.schema';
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
export declare class ReviewsService {
    private readonly reviewModel;
    constructor(reviewModel: Model<ReviewDocument>);
    findByProduct(productId: string, params?: FindReviewsParams): Promise<PaginatedReviews>;
}

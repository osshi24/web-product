import { ReviewsService } from './reviews.service';
export declare class ReviewsController {
    private readonly reviewsService;
    constructor(reviewsService: ReviewsService);
    findByProduct(id: string, sentiment?: string, source?: string, benefit?: string, page?: string, limit?: string): Promise<import("./reviews.service").PaginatedReviews>;
}

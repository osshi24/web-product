export type SortOption = 'score_desc' | 'created_desc' | 'reviews_desc';
export declare class QueryProductsDto {
    q?: string;
    category?: string;
    brand?: string;
    page?: number;
    limit?: number;
    sort?: SortOption;
}

import { Model } from 'mongoose';
import { ProductDocument } from './schemas/product.schema';
import { QueryProductsDto } from './dto/query-products.dto';
import { AnalyzeProductDto } from './dto/analyze-product.dto';
export interface CreateProductDto {
    name: string;
    brand?: string;
    category?: string;
    claimedBenefits: string[];
    description?: string;
}
export interface PaginatedProducts {
    data: ProductDocument[];
    total: number;
    page: number;
    limit: number;
}
export interface CreateOrFindResult {
    id: string;
    status: string;
    isNew: boolean;
}
export declare class ProductsService {
    private readonly productModel;
    constructor(productModel: Model<ProductDocument>);
    findAll(dto: QueryProductsDto): Promise<PaginatedProducts>;
    findOne(id: string): Promise<ProductDocument>;
    createOrFind(dto: AnalyzeProductDto | CreateProductDto): Promise<CreateOrFindResult>;
}

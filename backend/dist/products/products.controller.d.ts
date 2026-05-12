import { ProductsService } from './products.service';
import { PipelineService } from '../pipeline/pipeline.service';
import { QueryProductsDto } from './dto/query-products.dto';
import { AnalyzeProductDto } from './dto/analyze-product.dto';
export declare class ProductsController {
    private readonly productsService;
    private readonly pipelineService;
    constructor(productsService: ProductsService, pipelineService: PipelineService);
    findAll(query: QueryProductsDto): Promise<import("./products.service").PaginatedProducts>;
    analyze(dto: AnalyzeProductDto): Promise<{
        product_id: string;
        status: string;
    }>;
    getStatus(id: string): Promise<import("../pipeline/pipeline.service").PipelineStatus>;
    findOne(id: string): Promise<import("mongoose").Document<unknown, {}, import("./schemas/product.schema").Product, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/product.schema").Product & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }>;
}

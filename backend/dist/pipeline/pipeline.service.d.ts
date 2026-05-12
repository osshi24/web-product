import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
export interface PipelineStatus {
    product_id: string;
    status: string;
    step: string;
    progress: number;
    message: string;
}
export declare class PipelineService {
    private readonly httpService;
    private readonly configService;
    private readonly logger;
    private readonly llmServiceUrl;
    constructor(httpService: HttpService, configService: ConfigService);
    startAnalysis(productId: string, dto: {
        name: string;
        brand?: string;
        claimedBenefits: string[];
    }): Promise<string>;
    triggerPipeline(productId: string, payload: {
        name: string;
        brand?: string;
        category?: string;
        claimedBenefits: string[];
    }): Promise<void>;
    getStatus(productId: string): Promise<PipelineStatus>;
}

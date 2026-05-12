"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var PipelineService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PipelineService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = require("@nestjs/axios");
const config_1 = require("@nestjs/config");
const rxjs_1 = require("rxjs");
let PipelineService = PipelineService_1 = class PipelineService {
    httpService;
    configService;
    logger = new common_1.Logger(PipelineService_1.name);
    llmServiceUrl;
    constructor(httpService, configService) {
        this.httpService = httpService;
        this.configService = configService;
        this.llmServiceUrl =
            this.configService.get('LLM_SERVICE_URL') ??
                'http://localhost:8000';
    }
    async startAnalysis(productId, dto) {
        try {
            const res = await (0, rxjs_1.firstValueFrom)(this.httpService.post(`${this.llmServiceUrl}/analyze`, {
                product_id: productId,
                product_name: dto.name,
                brand: dto.brand ?? '',
                claimed_benefits: dto.claimedBenefits,
            }));
            return res.data?.task_id ?? productId;
        }
        catch (err) {
            this.logger.error(`Failed to start analysis for ${productId}: ${String(err)}`);
            return productId;
        }
    }
    async triggerPipeline(productId, payload) {
        await this.startAnalysis(productId, {
            name: payload.name,
            brand: payload.brand,
            claimedBenefits: payload.claimedBenefits,
        });
    }
    async getStatus(productId) {
        try {
            const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.llmServiceUrl}/analyze/${productId}/status`));
            return res.data;
        }
        catch {
            return {
                product_id: productId,
                status: 'unknown',
                step: '',
                progress: 0,
                message: 'Không thể lấy trạng thái',
            };
        }
    }
};
exports.PipelineService = PipelineService;
exports.PipelineService = PipelineService = PipelineService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [axios_1.HttpService,
        config_1.ConfigService])
], PipelineService);
//# sourceMappingURL=pipeline.service.js.map
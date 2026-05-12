import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

export interface PipelineStatus {
  product_id: string;
  status: string;
  step: string;
  progress: number;
  message: string;
}

@Injectable()
export class PipelineService {
  private readonly logger = new Logger(PipelineService.name);
  private readonly llmServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.llmServiceUrl =
      this.configService.get<string>('LLM_SERVICE_URL') ??
      'http://localhost:8000';
  }

  /**
   * Start the analysis pipeline for a product.
   * Returns the task_id from the LLM service (same as product_id).
   */
  async startAnalysis(
    productId: string,
    dto: { name: string; brand?: string; claimedBenefits: string[] },
  ): Promise<string> {
    try {
      const res = await firstValueFrom(
        this.httpService.post(`${this.llmServiceUrl}/analyze`, {
          product_id: productId,
          product_name: dto.name,
          brand: dto.brand ?? '',
          claimed_benefits: dto.claimedBenefits,
        }),
      );
      return (res.data?.task_id as string) ?? productId;
    } catch (err) {
      this.logger.error(
        `Failed to start analysis for ${productId}: ${String(err)}`,
      );
      return productId;
    }
  }

  /**
   * @deprecated Use startAnalysis instead. Kept for backward compatibility.
   */
  async triggerPipeline(
    productId: string,
    payload: {
      name: string;
      brand?: string;
      category?: string;
      claimedBenefits: string[];
    },
  ): Promise<void> {
    await this.startAnalysis(productId, {
      name: payload.name,
      brand: payload.brand,
      claimedBenefits: payload.claimedBenefits,
    });
  }

  /**
   * Get the current pipeline status for a product from the LLM service.
   */
  async getStatus(productId: string): Promise<PipelineStatus> {
    try {
      const res = await firstValueFrom(
        this.httpService.get<PipelineStatus>(
          `${this.llmServiceUrl}/analyze/${productId}/status`,
        ),
      );
      return res.data;
    } catch {
      return {
        product_id: productId,
        status: 'unknown',
        step: '',
        progress: 0,
        message: 'Không thể lấy trạng thái',
      };
    }
  }
}

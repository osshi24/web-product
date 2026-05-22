import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { ClassifyDemoDto } from './dto/classify-demo.dto';

export interface FeatureScore {
  feature: string;
  sentiment: string;
  score: number;
  evidence?: string;
}

export interface DemoCommentResult {
  index: number;
  comment: string;
  relevant: boolean;
  sentiment: string;
  comment_type: string;
  scores: FeatureScore[];
}

export interface DemoClassifyResult {
  results: DemoCommentResult[];
  model: string;
  processing_time: number;
}

@Injectable()
export class DemoService {
  private readonly logger = new Logger(DemoService.name);
  private readonly llmServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.llmServiceUrl =
      this.configService.get<string>('LLM_SERVICE_URL') ?? 'http://localhost:8000';
  }

  async classifyComments(dto: ClassifyDemoDto): Promise<DemoClassifyResult> {
    try {
      const res = await firstValueFrom(
        this.httpService.post<DemoClassifyResult>(
          `${this.llmServiceUrl}/demo/classify`,
          {
            comments: dto.comments,
            product_name: dto.product_name,
            claimed_benefits: dto.claimed_benefits ?? [],
          },
          { timeout: 600_000 },
        ),
      );
      return res.data;
    } catch (err) {
      this.logger.error(`Demo classify failed: ${String(err)}`);
      throw new ServiceUnavailableException(
        'Model Qwen chưa sẵn sàng hoặc đang tải. Vui lòng thử lại sau.',
      );
    }
  }
}

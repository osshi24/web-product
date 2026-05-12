import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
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

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
  ) {}

  async findAll(dto: QueryProductsDto): Promise<PaginatedProducts> {
    const { q, category, brand, page = 1, limit = 12, sort } = dto;
    const filter: Record<string, unknown> = {};

    if (q) {
      filter['$text'] = { $search: q };
    }
    if (category) {
      filter['category'] = category;
    }
    if (brand) {
      filter['brand'] = { $regex: new RegExp(brand, 'i') };
    }

    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (sort === 'score_desc') {
      sortOption = { overallScore: -1 };
    } else if (sort === 'created_desc') {
      sortOption = { createdAt: -1 };
    } else if (sort === 'reviews_desc') {
      sortOption = { totalReviews: -1 };
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.productModel.find(filter).sort(sortOption).skip(skip).limit(limit).exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<ProductDocument> {
    let product: ProductDocument | null = null;
    try {
      product = await this.productModel.findById(id).exec();
    } catch {
      // Invalid ObjectId format — treat as not found
    }
    if (!product) {
      throw new NotFoundException({
        error: 'NOT_FOUND',
        message: 'Không tìm thấy sản phẩm',
      });
    }
    return product;
  }

  async createOrFind(dto: AnalyzeProductDto | CreateProductDto): Promise<CreateOrFindResult> {
    const { name, brand = 'khác', category = 'khác', claimedBenefits, description } = dto as Required<CreateProductDto>;

    const existing = await this.productModel.findOne({
      name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      brand: { $regex: new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    }).exec();

    if (existing) {
      return {
        id: String(existing._id),
        status: existing.status,
        isNew: false,
      };
    }

    const created = await this.productModel.create({
      name,
      brand,
      category,
      claimedBenefits,
      description,
      status: 'pending',
    });

    return {
      id: String(created._id),
      status: created.status,
      isNew: true,
    };
  }
}

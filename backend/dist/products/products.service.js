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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const product_schema_1 = require("./schemas/product.schema");
let ProductsService = class ProductsService {
    productModel;
    constructor(productModel) {
        this.productModel = productModel;
    }
    async findAll(dto) {
        const { q, category, brand, page = 1, limit = 12, sort } = dto;
        const filter = {};
        if (q) {
            filter['$text'] = { $search: q };
        }
        if (category) {
            filter['category'] = category;
        }
        if (brand) {
            filter['brand'] = { $regex: new RegExp(brand, 'i') };
        }
        let sortOption = { createdAt: -1 };
        if (sort === 'score_desc') {
            sortOption = { overallScore: -1 };
        }
        else if (sort === 'created_desc') {
            sortOption = { createdAt: -1 };
        }
        else if (sort === 'reviews_desc') {
            sortOption = { totalReviews: -1 };
        }
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            this.productModel.find(filter).sort(sortOption).skip(skip).limit(limit).exec(),
            this.productModel.countDocuments(filter).exec(),
        ]);
        return { data, total, page, limit };
    }
    async findOne(id) {
        let product = null;
        try {
            product = await this.productModel.findById(id).exec();
        }
        catch {
        }
        if (!product) {
            throw new common_1.NotFoundException({
                error: 'NOT_FOUND',
                message: 'Không tìm thấy sản phẩm',
            });
        }
        return product;
    }
    async createOrFind(dto) {
        const { name, brand = 'khác', category = 'khác', claimedBenefits, description } = dto;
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
};
exports.ProductsService = ProductsService;
exports.ProductsService = ProductsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model])
], ProductsService);
//# sourceMappingURL=products.service.js.map
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProductDocument = HydratedDocument<Product>;

export interface CriteriaScore {
  name: string;
  score: number | null;
  positive_count: number;
  negative_count: number;
}

@Schema({ timestamps: true, collection: 'products' })
export class Product {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, trim: true }) brand: string;
  @Prop({ required: true }) category: string;
  @Prop() description: string;
  @Prop({ type: [String], required: true }) claimedBenefits: string[];
  @Prop() imageUrl: string;
  @Prop({ type: Number, default: null }) overallScore: number | null;
  @Prop({ type: Object }) sentimentRatio: Record<string, number>;
  @Prop({ type: [Object] }) criteriaScores: CriteriaScore[];
  @Prop({ type: Object }) sourceStats: Record<string, number>;
  @Prop({ default: 0 }) totalReviews: number;
  @Prop({
    type: String,
    enum: ['pending', 'processing', 'done', 'failed'],
    default: 'pending',
    required: true,
  })
  status: string;
  @Prop({ type: String, default: null }) errorMessage: string | null;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.index({ name: 'text', brand: 'text' });
ProductSchema.index({ brand: 1 });
ProductSchema.index({ status: 1 });
ProductSchema.index({ overallScore: -1 });

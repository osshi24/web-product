import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ReviewDocument = HydratedDocument<Review>;

@Schema({ timestamps: true, collection: 'reviews' })
export class Review {
  @Prop({ required: true }) productId: string;
  @Prop({
    type: String,
    enum: ['shopee', 'tiki', 'lazada', 'forum'],
    required: true,
  })
  source: string;
  @Prop({ required: true }) content: string;
  @Prop({ required: true }) contentHash: string;
  @Prop({ type: Date }) date: Date;
  @Prop({ type: Number }) rating: number;
  @Prop({ type: String, enum: ['positive', 'negative', 'neutral'] })
  sentiment: string;
  @Prop({ type: [String] }) keywords: string[];
  @Prop({ type: [String] }) relevantBenefits: string[];
  @Prop() rawUrl: string;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);

ReviewSchema.index({ productId: 1 });
ReviewSchema.index({ productId: 1, sentiment: 1 });
ReviewSchema.index({ productId: 1, source: 1 });
ReviewSchema.index(
  { productId: 1, contentHash: 1 },
  { unique: true },
);

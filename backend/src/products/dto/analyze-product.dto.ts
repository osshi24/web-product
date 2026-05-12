import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ArrayMinSize,
} from 'class-validator';

export class AnalyzeProductDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  claimedBenefits: string[];

  @IsOptional()
  @IsString()
  description?: string;
}

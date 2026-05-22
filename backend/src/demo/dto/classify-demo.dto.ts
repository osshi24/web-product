import { IsArray, IsString, ArrayMinSize, ArrayMaxSize, IsOptional } from 'class-validator';

export class ClassifyDemoDto {
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  comments: string[];

  @IsOptional()
  @IsString()
  product_name?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  claimed_benefits?: string[];
}

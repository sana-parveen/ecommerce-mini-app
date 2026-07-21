import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class ProductsQueryDto {
  @IsOptional()
  @IsString()
  cursor?: string;

  @Type(() => Number)
  @IsInt({ message: 'Page size must be an integer' })
  @Min(5, { message: 'Page size must be at least 5' })
  @Max(50, { message: 'Page size must be at most 50' })
  limit!: number;

  @IsOptional()
  @IsUUID('4', { message: 'Category must be a valid UUID' })
  category?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}

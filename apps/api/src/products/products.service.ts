import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../database/entities/product.entity';
import { Category } from '../database/entities/category.entity';
import { SponsoredItem } from '../database/entities/sponsored-item.entity';
import { ProductsQueryDto } from './dto/products-query.dto';
import {
  decodeCursor,
  encodeCursor,
  combinedIndexBeforeOrganic,
  getSponsoredSlotIndex,
  isSponsoredCombinedPosition,
} from './product.utils';

export type CatalogItem =
  | {
      type: 'product';
      id: string;
      name: string;
      description: string;
      price: string;
      categoryId: string;
      categoryName: string;
      createdAt: string;
    }
  | {
      type: 'sponsored';
      id: string;
      title: string;
      description: string;
      imageUrl: string | null;
    };

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(Category) private readonly categoryRepo: Repository<Category>,
    @InjectRepository(SponsoredItem)
    private readonly sponsoredRepo: Repository<SponsoredItem>,
  ) {}

  async listCategories() {
    const categories = await this.categoryRepo.find({ order: { name: 'ASC' } });
    return categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }));
  }

  async listProducts(query: ProductsQueryDto) {
    const limit = query.limit;
    const hasSearch = Boolean(query.search?.trim());
    const offset = query.offset ?? 0;

    const qb = this.productRepo
      .createQueryBuilder('product')
      .innerJoinAndSelect('product.category', 'category')
      .orderBy('product.createdAt', 'ASC')
      .addOrderBy('product.id', 'ASC');

    if (query.category) {
      qb.andWhere('product.categoryId = :categoryId', { categoryId: query.category });
    }

    if (hasSearch) {
      const term = `%${query.search!.trim()}%`;
      qb.andWhere(
        '(product.name ILIKE :term OR product.description ILIKE :term)',
        { term },
      );
    }

    if (query.cursor) {
      try {
        const cursor = decodeCursor(query.cursor);
        qb.andWhere(
          '(product.createdAt > :createdAt OR (product.createdAt = :createdAt AND product.id > :id))',
          { createdAt: cursor.createdAt, id: cursor.id },
        );
      } catch {
        throw new BadRequestException('Invalid pagination cursor');
      }
    }

    const products = await qb.take(limit + 1).getMany();
    const hasMore = products.length > limit;
    const pageProducts = hasMore ? products.slice(0, limit) : products;

    const organicItems: CatalogItem[] = pageProducts.map((p) => ({
      type: 'product',
      id: p.id,
      name: p.name,
      description: p.description,
      price: p.price,
      categoryId: p.categoryId,
      categoryName: p.category.name,
      createdAt: p.createdAt.toISOString(),
    }));

    let items: CatalogItem[] = organicItems;

    if (!hasSearch) {
      const sponsoredItems = await this.sponsoredRepo.find({
        where: { isActive: true },
        order: { createdAt: 'ASC' },
      });

      if (sponsoredItems.length > 0) {
        const merged: CatalogItem[] = [];
        let organicIdx = 0;
        let combined = combinedIndexBeforeOrganic(offset);

        while (organicIdx < organicItems.length) {
          const oneIndexed = combined + 1;

          if (isSponsoredCombinedPosition(oneIndexed)) {
            const slotIndex = getSponsoredSlotIndex(oneIndexed);
            const sponsored = sponsoredItems[slotIndex % sponsoredItems.length];
            merged.push({
              type: 'sponsored',
              id: sponsored.id,
              title: sponsored.title,
              description: sponsored.description,
              imageUrl: sponsored.imageUrl,
            });
            combined += 1;
            continue;
          }

          merged.push(organicItems[organicIdx]);
          organicIdx += 1;
          combined += 1;
        }

        items = merged;
      }
    }

    const lastProduct = pageProducts[pageProducts.length - 1];
    const nextCursor =
      hasMore && lastProduct
        ? encodeCursor({
            createdAt: lastProduct.createdAt.toISOString(),
            id: lastProduct.id,
          })
        : null;

    return {
      items,
      nextCursor,
      hasMore,
      organicCount: organicItems.length,
    };
  }
}

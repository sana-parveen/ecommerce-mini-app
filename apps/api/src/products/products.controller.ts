import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsQueryDto } from './dto/products-query.dto';
import { SessionGuard } from '../common/guards/session.guard';

@Controller()
@UseGuards(SessionGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('categories')
  listCategories() {
    return this.productsService.listCategories();
  }

  @Get('products')
  listProducts(@Query() query: ProductsQueryDto) {
    return this.productsService.listProducts(query);
  }
}

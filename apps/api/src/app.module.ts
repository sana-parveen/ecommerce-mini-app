import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { User } from './database/entities/user.entity';
import { Session } from './database/entities/session.entity';
import { Category } from './database/entities/category.entity';
import { Product } from './database/entities/product.entity';
import { SponsoredItem } from './database/entities/sponsored-item.entity';
import { LoginAttempt } from './database/entities/login-attempt.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [User, Session, Category, Product, SponsoredItem, LoginAttempt],
      synchronize: false,
      logging: process.env.NODE_ENV === 'development',
    }),
    AuthModule,
    ProductsModule,
  ],
})
export class AppModule {}

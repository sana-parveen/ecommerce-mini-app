import { DataSource } from 'typeorm';
import { User } from './entities/user.entity';
import { Session } from './entities/session.entity';
import { Category } from './entities/category.entity';
import { Product } from './entities/product.entity';
import { SponsoredItem } from './entities/sponsored-item.entity';
import { LoginAttempt } from './entities/login-attempt.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [User, Session, Category, Product, SponsoredItem, LoginAttempt],
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
});

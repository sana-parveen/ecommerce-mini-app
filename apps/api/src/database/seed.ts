import * as bcrypt from 'bcrypt';
import { AppDataSource } from './data-source';
import { User } from './entities/user.entity';
import { Category } from './entities/category.entity';
import { Product } from './entities/product.entity';
import { SponsoredItem } from './entities/sponsored-item.entity';

const CATEGORIES = [
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Clothing', slug: 'clothing' },
  { name: 'Home & Garden', slug: 'home-garden' },
  { name: 'Sports', slug: 'sports' },
  { name: 'Books', slug: 'books' },
  { name: 'Toys', slug: 'toys' },
  { name: 'Beauty', slug: 'beauty' },
  { name: 'Automotive', slug: 'automotive' },
  { name: 'Food & Beverage', slug: 'food-beverage' },
  { name: 'Health', slug: 'health' },
  { name: 'Office', slug: 'office' },
  { name: 'Pet Supplies', slug: 'pet-supplies' },
  { name: 'Jewelry', slug: 'jewelry' },
  { name: 'Music', slug: 'music' },
  { name: 'Outdoor', slug: 'outdoor' },
];

const ADJECTIVES = [
  'Premium',
  'Classic',
  'Modern',
  'Eco',
  'Pro',
  'Ultra',
  'Compact',
  'Deluxe',
  'Essential',
  'Smart',
];

const NOUNS = [
  'Headphones',
  'Jacket',
  'Lamp',
  'Ball',
  'Novel',
  'Puzzle',
  'Serum',
  'Mat',
  'Snack',
  'Vitamin',
  'Notebook',
  'Leash',
  'Ring',
  'Guitar',
  'Tent',
  'Speaker',
  'Sneakers',
  'Planter',
  'Racket',
  'Cookbook',
];

const DEMO_USERS = [
  { email: 'demo@example.com', password: 'Demo1234!' },
  { email: 'admin@example.com', password: 'Admin1234!' },
];

const SPONSORED_ITEMS = [
  {
    title: 'Summer Sale',
    description: 'Up to 40% off selected items this week.',
    imageUrl: null,
  },
  {
    title: 'Free Shipping',
    description: 'Free delivery on all orders through Sunday.',
    imageUrl: null,
  },
  {
    title: 'New Arrivals',
    description: 'Recently added products across every category.',
    imageUrl: null,
  },
  {
    title: 'Member Deals',
    description: 'Extra savings for newsletter subscribers.',
    imageUrl: null,
  },
  {
    title: 'Gift Cards',
    description: 'Digital gift cards available in any amount.',
    imageUrl: null,
  },
  {
    title: 'EcoLine Spotlight',
    description: 'Shop the latest from our EcoLine brand partners.',
    imageUrl: null,
  },
];

function buildProductName(index: number, categoryName: string): string {
  const adj = ADJECTIVES[index % ADJECTIVES.length];
  const noun = NOUNS[(index + categoryName.length) % NOUNS.length];
  return `${adj} ${categoryName} ${noun} ${index + 1}`;
}

function buildDescription(name: string, categoryName: string, index: number): string {
  const variants = [
    `${name} from the ${categoryName} range.`,
    `A solid ${categoryName.toLowerCase()} pick — ${name.toLowerCase()}.`,
    `${categoryName} item built for regular use.`,
  ];
  return variants[index % variants.length];
}

async function seed() {
  await AppDataSource.initialize();

  const userRepo = AppDataSource.getRepository(User);
  const categoryRepo = AppDataSource.getRepository(Category);
  const productRepo = AppDataSource.getRepository(Product);
  const sponsoredRepo = AppDataSource.getRepository(SponsoredItem);

  for (const demoUser of DEMO_USERS) {
    const existing = await userRepo.findOne({ where: { email: demoUser.email } });
    if (!existing) {
      const passwordHash = await bcrypt.hash(demoUser.password, 12);
      await userRepo.save(userRepo.create({ email: demoUser.email, passwordHash }));
      console.log(`Seeded user: ${demoUser.email}`);
    }
  }

  let categories = await categoryRepo.find();
  if (categories.length === 0) {
    categories = await categoryRepo.save(
      CATEGORIES.map((c) => categoryRepo.create(c)),
    );
    console.log(`Seeded ${categories.length} categories`);
  }

  const productCount = await productRepo.count();
  const targetCount = Number(process.env.SEED_PRODUCT_COUNT ?? 3000);

  if (productCount < targetCount) {
    const batchSize = 500;
    let created = productCount;

    while (created < targetCount) {
      const batch: Product[] = [];
      const remaining = targetCount - created;
      const size = Math.min(batchSize, remaining);

      for (let i = 0; i < size; i++) {
        const index = created + i;
        const category = categories[index % categories.length];
        const name = buildProductName(index, category.name);
        const price = ((index % 500) + 9.99).toFixed(2);

        batch.push(
          productRepo.create({
            name,
            description: buildDescription(name, category.name, index),
            price,
            categoryId: category.id,
            createdAt: new Date(Date.UTC(2024, 0, 1) + index * 60_000),
          }),
        );
      }

      await productRepo.save(batch);
      created += size;
      console.log(`Seeded products: ${created}/${targetCount}`);
    }
  } else {
    console.log(`Products already seeded (${productCount})`);
  }

  const sponsoredCount = await sponsoredRepo.count();
  if (sponsoredCount === 0) {
    await sponsoredRepo.save(
      SPONSORED_ITEMS.map((item) => sponsoredRepo.create(item)),
    );
    console.log(`Seeded ${SPONSORED_ITEMS.length} sponsored items`);
  }

  await AppDataSource.destroy();
  console.log('Seed complete');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

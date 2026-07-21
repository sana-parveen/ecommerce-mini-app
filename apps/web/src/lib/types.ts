export type ProductItem = {
  type: 'product';
  id: string;
  name: string;
  description: string;
  price: string;
  categoryId: string;
  categoryName: string;
  createdAt: string;
};

export type SponsoredItem = {
  type: 'sponsored';
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
};

export type CatalogItem = ProductItem | SponsoredItem;

export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type ProductsPage = {
  items: CatalogItem[];
  nextCursor: string | null;
  hasMore: boolean;
  organicCount: number;
};

export type User = {
  email: string;
};

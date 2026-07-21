'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { CatalogItem } from '@/lib/types';
import { QueryProvider } from '@/components/QueryProvider';

const PAGE_SIZE_OPTIONS = [5, 10, 20, 24, 50];

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

function CatalogItemCard({ item }: { item: CatalogItem }) {
  if (item.type === 'sponsored') {
    return (
      <article className="card product-card sponsored-card">
        <span className="sponsored-badge">Sponsored</span>
        <h3>{item.title}</h3>
        <p>{item.description}</p>
      </article>
    );
  }

  return (
    <article className="card product-card">
      <p className="muted">{item.categoryName}</p>
      <h3>{item.name}</h3>
      <p>{item.description}</p>
      <div className="price">${Number(item.price).toFixed(2)}</div>
    </article>
  );
}

function CatalogContent() {
  const router = useRouter();
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(24);
  const debouncedSearch = useDebouncedValue(search, 300);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => api.me(),
    retry: false,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.categories(),
    enabled: meQuery.isSuccess,
  });

  const productsQuery = useInfiniteQuery({
    queryKey: ['products', category, debouncedSearch, pageSize],
    queryFn: ({ pageParam }) =>
      api.products({
        limit: pageSize,
        cursor: pageParam?.cursor,
        offset: pageParam?.offset ?? 0,
        category: category || undefined,
        search: debouncedSearch || undefined,
      }),
    initialPageParam: { cursor: undefined as string | undefined, offset: 0 },
    getNextPageParam: (lastPage, _pages, lastPageParam) => {
      if (!lastPage.hasMore || !lastPage.nextCursor) return undefined;
      return {
        cursor: lastPage.nextCursor,
        offset: (lastPageParam?.offset ?? 0) + lastPage.organicCount,
      };
    },
    enabled: meQuery.isSuccess,
  });

  useEffect(() => {
    if (meQuery.isError) {
      router.replace('/login');
    }
  }, [meQuery.isError, router]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          productsQuery.hasNextPage &&
          !productsQuery.isFetchingNextPage
        ) {
          productsQuery.fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [
    productsQuery.fetchNextPage,
    productsQuery.hasNextPage,
    productsQuery.isFetchingNextPage,
  ]);

  const items = useMemo(
    () => productsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [productsQuery.data],
  );

  async function logout() {
    await api.logout();
    router.replace('/login');
  }

  if (meQuery.isLoading) {
    return <main className="container"><p className="muted">Loading…</p></main>;
  }

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>Product Catalog</h1>
          <p className="muted">Signed in as {meQuery.data?.email}</p>
        </div>
        <button className="btn btn-secondary" type="button" onClick={logout}>
          Sign out
        </button>
      </header>

      <section className="filters">
        <input
          className="input"
          placeholder="Search products by name or description"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          {(categoriesQuery.data ?? []).map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size} per page
            </option>
          ))}
        </select>
      </section>

      {productsQuery.isLoading ? (
        <p className="muted">Loading…</p>
      ) : productsQuery.isError ? (
        <p className="error">
          {productsQuery.error instanceof ApiError
            ? productsQuery.error.message
            : 'Failed to load products'}
        </p>
      ) : items.length === 0 ? (
        <p className="muted">No products match your filters.</p>
      ) : (
        <section className="grid" aria-live="polite">
          {items.map((item, index) => (
            <CatalogItemCard key={`${item.type}-${item.id}-${index}`} item={item} />
          ))}
        </section>
      )}

      <div ref={sentinelRef} className="sentinel" />

      {productsQuery.isFetchingNextPage ? (
        <p className="muted">Loading more…</p>
      ) : null}
    </main>
  );
}

export default function CatalogPage() {
  return (
    <QueryProvider>
      <CatalogContent />
    </QueryProvider>
  );
}

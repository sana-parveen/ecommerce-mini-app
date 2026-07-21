const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = 'Request failed';
    try {
      const body = (await response.json()) as { message?: string | string[] };
      message = Array.isArray(body.message)
        ? body.message.join(', ')
        : body.message ?? message;
    } catch {
      message = response.statusText || message;
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ email: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    request<{ success: boolean }>('/auth/logout', { method: 'POST' }),

  me: () => request<{ email: string }>('/auth/me'),

  categories: () => request<Array<{ id: string; name: string; slug: string }>>('/categories'),

  products: (params: {
    limit: number;
    cursor?: string;
    category?: string;
    search?: string;
    offset?: number;
  }) => {
    const query = new URLSearchParams();
    query.set('limit', String(params.limit));
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.category) query.set('category', params.category);
    if (params.search) query.set('search', params.search);
    if (params.offset !== undefined) query.set('offset', String(params.offset));

    return request<{
      items: import('./types').CatalogItem[];
      nextCursor: string | null;
      hasMore: boolean;
      organicCount: number;
    }>(`/products?${query.toString()}`);
  },
};

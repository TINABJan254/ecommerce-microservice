export const DEFAULT_PAGE_SIZE = 10;

export const emptyPagination = (pageSize = DEFAULT_PAGE_SIZE) => ({
  count: 0,
  next: null,
  previous: null,
  page: 1,
  pageSize,
});

export const getListResults = (payload) => {
  if (Array.isArray(payload)) return payload;
  return payload?.results || [];
};

export const getPaginationMeta = (payload, page, pageSize = DEFAULT_PAGE_SIZE) => {
  if (Array.isArray(payload)) {
    return {
      count: payload.length,
      next: null,
      previous: null,
      page,
      pageSize,
    };
  }

  return {
    count: payload?.count || 0,
    next: payload?.next || null,
    previous: payload?.previous || null,
    page,
    pageSize,
  };
};

export const buildPagedUrl = (baseUrl, page, pageSize = DEFAULT_PAGE_SIZE, params = {}) => {
  const searchParams = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, value);
    }
  });

  return `${baseUrl}?${searchParams.toString()}`;
};

export const totalPages = (pagination) => (
  Math.max(1, Math.ceil((pagination?.count || 0) / (pagination?.pageSize || DEFAULT_PAGE_SIZE)))
);

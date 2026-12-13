export function getPagination(page, limit) {
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function getPageInfo(total, page, limit) {
  return {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}

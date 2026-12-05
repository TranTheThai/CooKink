const mongoose = require('mongoose');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const DEFAULT_MAX_LIMIT = 30;
const CREATED_AT_DESC_SORT = { createdAt: -1, _id: -1 };

const toSafeInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeLimit = (limit, { defaultLimit = DEFAULT_LIMIT, maxLimit = DEFAULT_MAX_LIMIT } = {}) => {
  const parsedLimit = toSafeInteger(limit, defaultLimit);
  return Math.min(Math.max(parsedLimit, 1), maxLimit);
};

const normalizePagePagination = (
  { page, limit } = {},
  { defaultLimit = DEFAULT_LIMIT, maxLimit = DEFAULT_MAX_LIMIT } = {}
) => {
  const safePage = Math.max(toSafeInteger(page, DEFAULT_PAGE), DEFAULT_PAGE);
  const safeLimit = normalizeLimit(limit, { defaultLimit, maxLimit });

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
};

const buildPagePagination = ({ page, limit, total }) => {
  const safeTotal = Math.max(Number(total) || 0, 0);
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / limit);

  return {
    page,
    limit,
    total: safeTotal,
    totalPages,
    hasMore: page < totalPages,
  };
};

const formatPageResponse = ({ items, page, limit, total, includeDataAlias = true }) => {
  const response = {
    items,
    pagination: buildPagePagination({ page, limit, total }),
  };

  if (includeDataAlias) {
    response.data = items;
  }

  return response;
};

const toBase64Url = (value) =>
  Buffer.from(value, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

const fromBase64Url = (value) => {
  const normalized = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(`${normalized}${padding}`, 'base64').toString('utf8');
};

const encodeCreatedAtCursor = (item) => {
  const createdAt = item?.createdAt ? new Date(item.createdAt) : null;
  const id = item?._id ? String(item._id) : '';

  if (!createdAt || Number.isNaN(createdAt.getTime()) || !mongoose.isValidObjectId(id)) {
    return null;
  }

  return toBase64Url(JSON.stringify({ createdAt: createdAt.toISOString(), id }));
};

const decodeCreatedAtCursor = (cursor) => {
  if (!cursor || typeof cursor !== 'string') return null;

  try {
    const payload = JSON.parse(fromBase64Url(cursor));
    const createdAt = new Date(payload?.createdAt);
    const id = String(payload?.id || '');

    if (Number.isNaN(createdAt.getTime()) || !mongoose.isValidObjectId(id)) {
      return null;
    }

    return {
      createdAt,
      _id: new mongoose.Types.ObjectId(id),
    };
  } catch (_error) {
    return null;
  }
};

const normalizeCursorPagination = (
  { cursor, limit } = {},
  { defaultLimit = DEFAULT_LIMIT, maxLimit = DEFAULT_MAX_LIMIT } = {}
) => ({
  cursor: decodeCreatedAtCursor(cursor),
  limit: normalizeLimit(limit, { defaultLimit, maxLimit }),
});

const buildCreatedAtCursorFilter = (cursor) => {
  if (!cursor) return {};

  return {
    $or: [
      { createdAt: { $lt: cursor.createdAt } },
      {
        createdAt: cursor.createdAt,
        _id: { $lt: cursor._id },
      },
    ],
  };
};

const getCursorPage = (rows, limit) => {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? encodeCreatedAtCursor(items[items.length - 1]) : null;

  return {
    items,
    nextCursor,
    hasMore,
  };
};

const formatCursorResponse = ({ items, nextCursor, hasMore, includeDataAlias = true }) => {
  const response = {
    items,
    nextCursor,
    hasMore,
  };

  if (includeDataAlias) {
    response.data = items;
  }

  return response;
};

module.exports = {
  CREATED_AT_DESC_SORT,
  DEFAULT_LIMIT,
  DEFAULT_MAX_LIMIT,
  buildCreatedAtCursorFilter,
  buildPagePagination,
  decodeCreatedAtCursor,
  encodeCreatedAtCursor,
  formatCursorResponse,
  formatPageResponse,
  getCursorPage,
  normalizeCursorPagination,
  normalizeLimit,
  normalizePagePagination,
};

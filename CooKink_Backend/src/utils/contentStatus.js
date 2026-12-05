const ACTIVE_OR_LEGACY_CONTENT_STATUS_FILTER = {
  $and: [
    { $or: [{ contentStatus: 'active' }, { contentStatus: { $exists: false } }] },
    { $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }] },
  ],
};

const NOT_SOFT_DELETED_FILTER = {
  $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
};

const withActiveOrLegacyContentStatus = (filter = {}) => {
  if (filter.$or || filter.$and) {
    return {
      $and: [filter, ACTIVE_OR_LEGACY_CONTENT_STATUS_FILTER],
    };
  }

  return {
    ...filter,
    ...ACTIVE_OR_LEGACY_CONTENT_STATUS_FILTER,
  };
};

const withNotSoftDeleted = (filter = {}) => {
  if (filter.$or || filter.$and) {
    return {
      $and: [filter, NOT_SOFT_DELETED_FILTER],
    };
  }

  return {
    ...filter,
    ...NOT_SOFT_DELETED_FILTER,
  };
};

module.exports = {
  ACTIVE_OR_LEGACY_CONTENT_STATUS_FILTER,
  NOT_SOFT_DELETED_FILTER,
  withActiveOrLegacyContentStatus,
  withNotSoftDeleted,
};

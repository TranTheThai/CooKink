import i18n from '../i18n';

export const REPORT_REASON_OPTIONS = [
  {
    value: 'spam',
    label: i18n.t('report.reason.spam.label'),
    description: i18n.t('report.reason.spam.description'),
  },
  {
    value: 'sensitive_content',
    label: i18n.t('report.reason.sensitive.label'),
    description: i18n.t('report.reason.sensitive.description'),
  },
  {
    value: 'harassment',
    label: i18n.t('report.reason.harassment.label'),
    description: i18n.t('report.reason.harassment.description'),
  },
  {
    value: 'violence_or_hate',
    label: i18n.t('report.reason.violence.label'),
    description: i18n.t('report.reason.violence.description'),
  },
  {
    value: 'false_information',
    label: i18n.t('report.reason.falseInformation.label'),
    description: i18n.t('report.reason.falseInformation.description'),
  },
  {
    value: 'dangerous_food_info',
    label: i18n.t('report.reason.dangerousFood.label'),
    description: i18n.t('report.reason.dangerousFood.description'),
  },
  {
    value: 'intellectual_property',
    label: i18n.t('report.reason.intellectualProperty.label'),
    description: i18n.t('report.reason.intellectualProperty.description'),
  },
  {
    value: 'other',
    label: i18n.t('report.reason.other.label'),
    description: i18n.t('report.reason.other.description'),
  },
] as const;

export const reportReasonLabelMap: Record<string, string> = {
  spam: i18n.t('report.reason.spam.label'),
  sensitive_content: i18n.t('report.reason.sensitive.label'),
  harassment: i18n.t('report.reason.harassment.label'),
  violence_or_hate: i18n.t('report.reason.violence.label'),
  false_information: i18n.t('report.reason.falseInformation.label'),
  dangerous_food_info: i18n.t('report.reason.dangerousFood.label'),
  intellectual_property: i18n.t('report.reason.intellectualProperty.label'),
  other: i18n.t('report.reason.other.label'),
};

export const reportTargetTypeLabelMap: Record<string, string> = {
  post: i18n.t('report.target.post'),
  recipe: i18n.t('report.target.recipe'),
  comment: i18n.t('report.target.comment'),
  rating: i18n.t('report.target.rating'),
};

export const reportStatusLabelMap: Record<string, string> = {
  pending: i18n.t('report.status.pending'),
  resolved: i18n.t('report.status.resolved'),
  rejected: i18n.t('report.status.rejected'),
};

export const adminActionLabelMap: Record<string, string> = {
  none: i18n.t('report.adminAction.none'),
  hide: i18n.t('report.adminAction.hide'),
  delete: i18n.t('report.adminAction.delete'),
};

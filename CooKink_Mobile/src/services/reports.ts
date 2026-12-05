import { apiRequest } from './api';

export type ReportTargetType = 'recipe' | 'post' | 'comment' | 'rating' | 'user';

export type ReportReason =
  | 'spam'
  | 'sensitive_content'
  | 'harassment'
  | 'violence_or_hate'
  | 'false_information'
  | 'dangerous_food_info'
  | 'intellectual_property'
  | 'other';

export interface CreateReportPayload {
  reportTargetType: ReportTargetType;
  reportTargetId: string;
  reportReason: ReportReason;
  note?: string;
}

export interface CreateReportResult {
  success: boolean;
  message: string;
  report?: any;
  isDuplicate?: boolean;
}

export const createReport = async (token: string, payload: CreateReportPayload): Promise<CreateReportResult> => {
  try {
    const data = await apiRequest<any>('/reports', {
      method: 'POST',
      token,
      body: payload,
    });
    
    // Normal success
    if (data?.success !== false) {
      return {
        success: true,
        message: data?.message || 'Đã gửi báo cáo thành công.',
        report: data?.report || data?.data?.report || data?.data || null,
      };
    }
    
    return {
      success: false,
      message: data?.message || 'Không thể gửi báo cáo.',
    };
  } catch (error: any) {
    console.error('Error creating report:', error);
    
    // Check if duplicate 409
    if (error.status === 409 || error.message?.includes('409') || error.response?.status === 409) {
      return {
        success: false,
        message: 'Bạn đã báo cáo nội dung này rồi.',
        isDuplicate: true,
      };
    }
    
    // Check if error response has a message string
    const errorMessage = error.message || 'Không thể gửi báo cáo. Vui lòng thử lại.';
    
    // If backend returns 409 in the error message payload itself
    if (errorMessage.includes('Bạn đã báo cáo nội dung này rồi')) {
      return {
        success: false,
        message: 'Bạn đã báo cáo nội dung này rồi.',
        isDuplicate: true,
      };
    }

    return {
      success: false,
      message: errorMessage,
    };
  }
};

export const getAuthErrorMessage = (message?: string) => {
  const normalized = String(message || '').trim();

  if (normalized === 'Invalid credentials') return 'Email hoặc mật khẩu không đúng.';
  if (normalized === 'Missing fields') return 'Vui lòng nhập đầy đủ thông tin.';
  if (normalized === 'Email exists') return 'Email này đã được sử dụng.';
  if (normalized === 'Register failed') return 'Không thể tạo tài khoản. Vui lòng thử lại.';
  if (normalized === 'Login failed') return 'Không thể đăng nhập. Vui lòng thử lại.';
  if (normalized === 'Failed to fetch user') return 'Không thể tải thông tin tài khoản.';

  return normalized || 'Có lỗi xảy ra. Vui lòng thử lại.';
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react-native';
import Screen from '../../src/components/Screen';
import { MobileAuthLayout, authFormStyles } from '../../src/components/auth/MobileAuthLayout';
import { AppButton, AppInput, AppText, LoadingState } from '../../src/components/ui';
import { APP_ROUTES } from '../../src/constants/routes';
import { useAuth } from '../../src/context/AuthContext';
import { useToast } from '../../src/context/ToastContext';
import { registerWithEmail } from '../../src/services/auth';
import { COLORS, SPACING } from '../../src/theme';
import { getAuthErrorMessage } from '../../src/utils/authMessages';

type RegisterErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

const isValidRedirect = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  return value.startsWith('/') && !value.startsWith('//') && !value.includes('://');
};

export default function SignUp() {
  const router = useRouter();
  const params = useLocalSearchParams<{ redirectTo?: string }>();
  const { login, isAuthenticated, isLoading } = useAuth();
  const { success, error } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = useMemo(
    () => (isValidRedirect(params.redirectTo) ? params.redirectTo : APP_ROUTES.tabs),
    [params.redirectTo],
  );

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(redirectTo as any);
    }
  }, [isAuthenticated, isLoading, redirectTo, router]);

  const validate = () => {
    const nextErrors: RegisterErrors = {};
    const normalizedEmail = email.trim().toLowerCase();

    if (!name.trim()) nextErrors.name = 'Vui lòng nhập tên hiển thị.';
    if (!normalizedEmail) nextErrors.email = 'Vui lòng nhập email.';
    else if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) nextErrors.email = 'Email không hợp lệ.';
    if (password.length < 6) nextErrors.password = 'Mật khẩu cần ít nhất 6 ký tự.';
    if (confirmPassword !== password) nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting || !validate()) return;

    try {
      setIsSubmitting(true);
      const response = await registerWithEmail({
        name,
        email,
        password,
      });

      await login(response.token, response.user);
      success({ title: 'Đăng ký thành công', message: 'Tài khoản CooKink của bạn đã sẵn sàng.' });
      router.replace(redirectTo as any);
    } catch (err: any) {
      error({
        title: 'Đăng ký thất bại',
        message: getAuthErrorMessage(err?.message),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <Screen>
        <LoadingState title="Đang kiểm tra phiên đăng nhập..." />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <MobileAuthLayout
          heading="Tạo tài khoản mới"
          subheading="Bắt đầu lưu công thức, xây dựng bếp cá nhân và kết nối với cộng đồng CooKink."
        >
          <View style={authFormStyles.form}>
            <AppInput
              label="Tên hiển thị"
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              leftIcon={<UserRound size={18} color={COLORS.muted} />}
              autoComplete="name"
              placeholder="Tên của bạn"
              containerStyle={authFormStyles.inputContainer}
              inputContainerStyle={[
                authFormStyles.inputWrap,
                errors.name ? authFormStyles.inputWrapError : null,
              ]}
              inputStyle={authFormStyles.inputText}
            />

            <AppInput
              label="Email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              error={errors.email}
              leftIcon={<Mail size={18} color={COLORS.muted} />}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              placeholder="Nhập email của bạn"
              containerStyle={authFormStyles.inputContainer}
              inputContainerStyle={[
                authFormStyles.inputWrap,
                errors.email ? authFormStyles.inputWrapError : null,
              ]}
              inputStyle={authFormStyles.inputText}
            />

            <AppInput
              label="Mật khẩu"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              error={errors.password}
              leftIcon={<Lock size={18} color={COLORS.muted} />}
              rightIcon={
                <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={10}>
                  {showPassword ? (
                    <EyeOff size={18} color={COLORS.muted} />
                  ) : (
                    <Eye size={18} color={COLORS.muted} />
                  )}
                </Pressable>
              }
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              placeholder="Ít nhất 6 ký tự"
              containerStyle={authFormStyles.inputContainer}
              inputContainerStyle={[
                authFormStyles.inputWrap,
                errors.password ? authFormStyles.inputWrapError : null,
              ]}
              inputStyle={authFormStyles.inputText}
            />

            <AppInput
              label="Nhập lại mật khẩu"
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
              }}
              error={errors.confirmPassword}
              leftIcon={<Lock size={18} color={COLORS.muted} />}
              rightIcon={
                <Pressable
                  onPress={() => setShowConfirmPassword((prev) => !prev)}
                  hitSlop={10}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} color={COLORS.muted} />
                  ) : (
                    <Eye size={18} color={COLORS.muted} />
                  )}
                </Pressable>
              }
              secureTextEntry={!showConfirmPassword}
              autoComplete="new-password"
              placeholder="Xác nhận mật khẩu"
              containerStyle={authFormStyles.inputContainer}
              inputContainerStyle={[
                authFormStyles.inputWrap,
                errors.confirmPassword ? authFormStyles.inputWrapError : null,
              ]}
              inputStyle={authFormStyles.inputText}
            />

            <AppButton
              title="Đăng ký"
              loading={isSubmitting}
              onPress={handleSubmit}
              fullWidth
              size="lg"
              style={styles.submit}
              textStyle={styles.submitText}
            />

            <View style={styles.switchRow}>
              <AppText variant="body" color={COLORS.muted}>
                Đã có tài khoản?
              </AppText>
              <Pressable
                hitSlop={10}
                onPress={() =>
                  router.replace({
                    pathname: APP_ROUTES.signIn,
                    params: isValidRedirect(params.redirectTo)
                      ? { redirectTo: params.redirectTo }
                      : undefined,
                  } as any)
                }
              >
                <AppText variant="label" color={COLORS.primaryDark}>
                  Đăng nhập
                </AppText>
              </Pressable>
            </View>

            <View style={{ alignItems: 'center', marginTop: 24 }}>
              <Pressable
                hitSlop={10}
                onPress={() => router.replace('/')}
                style={{ paddingVertical: 8, paddingHorizontal: 16, backgroundColor: '#F3F4F6', borderRadius: 20 }}
              >
                <AppText variant="body" color={COLORS.text}>
                  Tiếp tục khám phá (Khách)
                </AppText>
              </Pressable>
            </View>
          </View>
        </MobileAuthLayout>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  submit: {
    marginTop: SPACING.sm,
  },
  submitText: {
    fontSize: 18,
    lineHeight: 24,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: SPACING.xs,
  },
});

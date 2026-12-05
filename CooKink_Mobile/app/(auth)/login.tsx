import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Eye, EyeOff, Lock, Mail } from 'lucide-react-native';
import Screen from '../../src/components/Screen';
import { MobileAuthLayout, authFormStyles } from '../../src/components/auth/MobileAuthLayout';
import { AppButton, AppInput, AppText, LoadingState } from '../../src/components/ui';
import { useAuth } from '../../src/context/AuthContext';
import { useToast } from '../../src/context/ToastContext';
import { APP_ROUTES } from '../../src/constants/routes';
import { COLORS, SPACING } from '../../src/theme';
import { loginWithEmail } from '../../src/services/auth';
import { getAuthErrorMessage } from '../../src/utils/authMessages';

type LoginErrors = {
  email?: string;
  password?: string;
};

const isValidRedirect = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  return value.startsWith('/') && !value.startsWith('//') && !value.includes('://');
};

export default function SignIn() {
  const router = useRouter();
  const params = useLocalSearchParams<{ redirectTo?: string }>();
  const { login, isAuthenticated, isLoading } = useAuth();
  const { success, error, info } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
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
    const nextErrors: LoginErrors = {};
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) nextErrors.email = 'Vui lòng nhập email.';
    else if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) nextErrors.email = 'Email không hợp lệ.';
    if (!password.trim()) nextErrors.password = 'Vui lòng nhập mật khẩu.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting || !validate()) return;

    try {
      setIsSubmitting(true);
      const response = await loginWithEmail({
        email,
        password,
      });

      await login(response.token, response.user);
      success({ title: 'Đăng nhập thành công', message: 'Chào mừng bạn quay lại CooKink.' });
      router.replace(redirectTo as any);
    } catch (err: any) {
      error({
        title: 'Đăng nhập thất bại',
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
          heading="Chào mừng trở lại!"
          subheading="Đăng nhập để tiếp tục khám phá hàng ngàn công thức ngon mỗi ngày."
        >
          <View style={authFormStyles.form}>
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
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              containerStyle={authFormStyles.inputContainer}
              inputContainerStyle={[
                authFormStyles.inputWrap,
                errors.password ? authFormStyles.inputWrapError : null,
              ]}
              inputStyle={authFormStyles.inputText}
            />

            <View style={styles.utilityRow}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: rememberMe }}
                style={styles.checkboxRow}
                onPress={() => setRememberMe((prev) => !prev)}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxActive]}>
                  {rememberMe ? <Check size={14} color={COLORS.white} strokeWidth={3} /> : null}
                </View>
                <AppText variant="body" style={styles.utilityText}>
                  Ghi nhớ đăng nhập
                </AppText>
              </Pressable>

              <Pressable
                hitSlop={10}
                onPress={() => router.push('/forgot-password')}
              >
                <AppText variant="label" color={COLORS.primaryDark}>
                  Quên mật khẩu?
                </AppText>
              </Pressable>
            </View>

            <AppButton
              title="Đăng nhập"
              loading={isSubmitting}
              onPress={handleSubmit}
              fullWidth
              size="lg"
              style={styles.submit}
              textStyle={styles.submitText}
            />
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
            <View style={styles.switchRow}>
              <AppText variant="body" color={COLORS.muted}>
                Chưa có tài khoản?
              </AppText>
              <Pressable
                hitSlop={10}
                onPress={() =>
                  router.push({
                    pathname: APP_ROUTES.signUp,
                    params: isValidRedirect(params.redirectTo)
                      ? { redirectTo: params.redirectTo }
                      : undefined,
                  } as any)
                }
              >
                <AppText variant="label" color={COLORS.primaryDark}>
                  Đăng ký ngay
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
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginTop: 2,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    flexShrink: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#CEC9F9',
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  utilityText: {
    color: '#4B5563',
  },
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

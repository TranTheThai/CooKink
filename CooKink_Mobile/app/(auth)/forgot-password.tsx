import React, { useState, useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
  Keyboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Mail, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react-native';
import Screen from '../../src/components/Screen';
import { MobileAuthLayout, authFormStyles } from '../../src/components/auth/MobileAuthLayout';
import { AppButton, AppInput, AppText } from '../../src/components/ui';
import { useToast } from '../../src/context/ToastContext';
import { COLORS, SPACING } from '../../src/theme';
import {
  requestPasswordResetOtp,
  verifyResetOtp,
  resetPasswordWithOtp,
} from '../../src/services/auth';

type Step = 'EMAIL' | 'OTP' | 'PASSWORD';

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export default function ForgotPassword() {
  const router = useRouter();
  const { success, error: showError, info } = useToast();

  const [step, setStep] = useState<Step>('EMAIL');
  const [isLoading, setIsLoading] = useState(false);

  // Email State
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  // OTP State
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [countdown, setCountdown] = useState(0);

  // Password State
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Countdown timer effect
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [countdown]);

  const handleSendEmail = async () => {
    Keyboard.dismiss();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setEmailError('Vui lòng nhập email');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      setEmailError('Email không hợp lệ');
      return;
    }

    setIsLoading(true);
    setEmailError('');
    try {
      const res = await requestPasswordResetOtp(normalizedEmail);
      success({ title: 'Thành công', message: res.message });
      setStep('OTP');
      setCountdown(60);
    } catch (err: any) {
      if (err.status === 429) {
        showError({ title: 'Đợi một chút', message: err.message || 'Vui lòng đợi 60 giây' });
        setStep('OTP');
        // Let user continue with previous OTP
      } else {
        showError({ title: 'Lỗi', message: err.message || 'Không thể gửi email. Vui lòng thử lại.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    Keyboard.dismiss();
    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6 || !/^\d+$/.test(cleanOtp)) {
      setOtpError('Mã xác nhận phải gồm 6 chữ số');
      return;
    }

    setIsLoading(true);
    setOtpError('');
    try {
      const res = await verifyResetOtp(email, cleanOtp);
      info({ title: 'Thành công', message: res.message });
      setStep('PASSWORD');
    } catch (err: any) {
      setOtpError(err.message || 'Mã xác nhận không hợp lệ.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    Keyboard.dismiss();
    if (!password) {
      setPasswordError('Vui lòng nhập mật khẩu mới');
      return;
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setPasswordError('Mật khẩu phải từ 8 ký tự, gồm chữ cái và số');
      return;
    }
    if (password !== confirmPassword) {
      setPasswordError('Xác nhận mật khẩu không khớp');
      return;
    }

    setIsLoading(true);
    setPasswordError('');
    try {
      const res = await resetPasswordWithOtp({ email, otp, password, confirmPassword });
      success({ title: 'Thành công', message: res.message || 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' });
      router.replace('/login');
    } catch (err: any) {
      setPasswordError(err.message || 'Lỗi đặt lại mật khẩu');
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = () => {
    if (step === 'EMAIL') {
      return (
        <View style={authFormStyles.form}>
          <AppText variant="title" style={{ marginBottom: 8, fontSize: 24 }}>Quên mật khẩu</AppText>
          <AppText variant="body" color={COLORS.muted} style={{ marginBottom: 24 }}>
            Nhập email của bạn để nhận mã xác nhận đặt lại mật khẩu.
          </AppText>

          <AppInput
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setEmailError('');
            }}
            error={emailError}
            leftIcon={<Mail size={18} color={COLORS.muted} />}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="Nhập email của bạn"
            containerStyle={authFormStyles.inputContainer}
            inputContainerStyle={[
              authFormStyles.inputWrap,
              emailError ? authFormStyles.inputWrapError : null,
            ]}
            inputStyle={authFormStyles.inputText}
          />

          <AppButton
            title="Gửi mã xác nhận"
            loading={isLoading}
            onPress={handleSendEmail}
            fullWidth
            size="lg"
            style={styles.submit}
            textStyle={styles.submitText}
          />
          
          <Pressable style={styles.backButton} onPress={() => router.back()} hitSlop={10}>
            <ArrowLeft size={18} color={COLORS.primaryDark} style={{ marginRight: 6 }} />
            <AppText variant="body" color={COLORS.primaryDark} style={{ fontWeight: '600' }}>
              Quay lại đăng nhập
            </AppText>
          </Pressable>
        </View>
      );
    }

    if (step === 'OTP') {
      return (
        <View style={authFormStyles.form}>
          <AppText variant="title" style={{ marginBottom: 8, fontSize: 24 }}>Nhập mã xác nhận</AppText>
          <AppText variant="body" color={COLORS.muted} style={{ marginBottom: 24 }}>
            Vui lòng nhập mã 6 số được gửi đến {email}
          </AppText>

          <AppInput
            label="Mã OTP"
            value={otp}
            onChangeText={(text) => {
              setOtp(text.replace(/[^0-9]/g, '').slice(0, 6));
              setOtpError('');
            }}
            error={otpError}
            keyboardType="number-pad"
            placeholder="Nhập 6 số"
            maxLength={6}
            containerStyle={authFormStyles.inputContainer}
            inputContainerStyle={[
              authFormStyles.inputWrap,
              otpError ? authFormStyles.inputWrapError : null,
            ]}
            inputStyle={[authFormStyles.inputText, { letterSpacing: 8, fontSize: 24, textAlign: 'center' }]}
          />

          <AppButton
            title="Xác nhận mã"
            loading={isLoading}
            onPress={handleVerifyOtp}
            fullWidth
            size="lg"
            style={styles.submit}
            textStyle={styles.submitText}
          />

          <View style={styles.resendContainer}>
            {countdown > 0 ? (
              <AppText variant="body" color={COLORS.muted}>
                Gửi lại mã sau {formatTime(countdown)}
              </AppText>
            ) : (
              <Pressable onPress={handleSendEmail} disabled={isLoading}>
                <AppText variant="body" color={COLORS.primaryDark} style={{ fontWeight: '600' }}>
                  Gửi lại mã xác nhận
                </AppText>
              </Pressable>
            )}
          </View>

          <Pressable style={styles.backButton} onPress={() => setStep('EMAIL')} hitSlop={10}>
            <AppText variant="body" color={COLORS.muted} style={{ fontWeight: '500' }}>
              Đổi email khác
            </AppText>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={authFormStyles.form}>
        <AppText variant="title" style={{ marginBottom: 8, fontSize: 24 }}>Mật khẩu mới</AppText>
        <AppText variant="body" color={COLORS.muted} style={{ marginBottom: 24 }}>
          Mật khẩu cần tối thiểu 8 ký tự, bao gồm chữ cái và số.
        </AppText>

        <AppInput
          label="Mật khẩu mới"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setPasswordError('');
          }}
          error={passwordError}
          leftIcon={<Lock size={18} color={COLORS.muted} />}
          rightIcon={
            <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={10}>
              {showPassword ? (
                <EyeOff size={18} color={COLORS.muted} />
              ) : (
                <Eye size={18} color={COLORS.muted} />
              )}
            </Pressable>
          }
          secureTextEntry={!showPassword}
          placeholder="Nhập mật khẩu mới"
          containerStyle={authFormStyles.inputContainer}
          inputContainerStyle={[
            authFormStyles.inputWrap,
            passwordError ? authFormStyles.inputWrapError : null,
          ]}
          inputStyle={authFormStyles.inputText}
        />

        <AppInput
          label="Xác nhận mật khẩu mới"
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            setPasswordError('');
          }}
          leftIcon={<Lock size={18} color={COLORS.muted} />}
          rightIcon={
            <Pressable onPress={() => setShowConfirmPassword(!showConfirmPassword)} hitSlop={10}>
              {showConfirmPassword ? (
                <EyeOff size={18} color={COLORS.muted} />
              ) : (
                <Eye size={18} color={COLORS.muted} />
              )}
            </Pressable>
          }
          secureTextEntry={!showConfirmPassword}
          placeholder="Nhập lại mật khẩu mới"
          containerStyle={authFormStyles.inputContainer}
          inputContainerStyle={[
            authFormStyles.inputWrap,
            passwordError ? authFormStyles.inputWrapError : null,
          ]}
          inputStyle={authFormStyles.inputText}
        />

        <AppButton
          title="Đổi mật khẩu"
          loading={isLoading}
          onPress={handleResetPassword}
          fullWidth
          size="lg"
          style={styles.submit}
          textStyle={styles.submitText}
        />
      </View>
    );
  };

  return (
    <Screen scroll>
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <MobileAuthLayout
          heading={step === 'EMAIL' ? 'Quên mật khẩu' : step === 'OTP' ? 'Xác thực email' : 'Bảo mật'}
          subheading="Tính năng khôi phục mật khẩu thông qua mã OTP."
        >
          {renderContent()}
        </MobileAuthLayout>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  keyboardAvoiding: {
    flex: 1,
  },
  submit: {
    marginTop: SPACING.md,
    borderRadius: 16,
    height: 56,
  },
  submitText: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.xl,
    padding: SPACING.sm,
  },
  resendContainer: {
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
});

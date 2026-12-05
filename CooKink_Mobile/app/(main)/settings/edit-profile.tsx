import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { ChevronLeft, Camera, User, Mail, AlignLeft, AtSign, Save } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import { updateProfile } from '../../../src/services/auth';
import { uploadImageToCloudinary } from '../../../src/services/upload';
import UserAvatar from '../../../src/components/ui/UserAvatar';
import { AppText } from '../../../src/components/ui/AppText';
import { AppTextInput } from '../../../src/components/ui/AppTextInput';

const ProfileEditField = ({
  label,
  required,
  icon: Icon,
  value,
  onChangeText,
  placeholder,
  multiline,
  editable = true,
  helperText,
  isDark,
  ...props
}: any) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View className="mb-5">
      <View className="flex-row items-center mb-2">
        <AppText weight="semiBold" className="text-[15px] text-slate-700 dark:text-slate-300">
          {label}
        </AppText>
        {required && <AppText weight="bold" className="text-red-500 ml-1">*</AppText>}
      </View>
      
      <View 
        className={`flex-row items-${multiline ? 'start' : 'center'} rounded-[20px] px-4 border ${
          !editable 
            ? 'bg-[#F3F6FA] dark:bg-slate-800/60 border-transparent dark:border-slate-800' 
            : isFocused 
              ? 'bg-white dark:bg-slate-900 border-[#8670ff] dark:border-[#8670ff]' 
              : 'bg-[#F8FAFC] dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800'
        } ${multiline ? 'min-h-[120px] py-3' : 'h-[56px]'}`}
      >
        {Icon && (
          <Icon 
            size={20} 
            color={!editable ? (isDark ? '#64748b' : '#94a3b8') : isFocused ? '#8670ff' : (isDark ? '#94a3b8' : '#64748b')} 
            className={multiline ? 'mt-1 mr-3' : 'mr-3'} 
          />
        )}
        <AppTextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
          editable={editable}
          multiline={multiline}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className={`flex-1 text-[16px] ${!editable ? 'text-slate-500 dark:text-slate-400' : 'text-slate-950 dark:text-white'}`}
          {...props}
        />
      </View>
      {helperText && (
        <AppText className="text-[13px] text-slate-500 mt-2 ml-1">{helperText}</AppText>
      )}
    </View>
  );
};

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, token, updateUser } = useAuth();
  const { isDark } = useTheme();

  const [avatarUri, setAvatarUri] = useState<string | null>(user?.avatar || null);
  const [displayName, setDisplayName] = useState(user?.name || user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Kick out guests
  if (!token || !user) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center">
        <Stack.Screen options={{ title: 'Chỉnh sửa hồ sơ' }} />
        <Text className="text-slate-500 mb-4">Vui lòng đăng nhập</Text>
      </View>
    );
  }

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Bạn cần cấp quyền truy cập thư viện ảnh để đổi Avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      Alert.alert('Lỗi', 'Tên hiển thị không được để trống.');
      return;
    }

    setIsSubmitting(true);
    try {
      let avatarUrl = user.avatar;

      // Upload if avatarUri changed and is a local file
      if (avatarUri && avatarUri !== user.avatar && !avatarUri.startsWith('http')) {
        const uploadedUrl = await uploadImageToCloudinary(avatarUri, 'avatars', token);
        if (uploadedUrl) {
          avatarUrl = uploadedUrl;
        } else {
          Alert.alert('Lỗi', 'Không thể tải ảnh lên. Vui lòng thử lại.');
          setIsSubmitting(false);
          return;
        }
      }

      const payload = {
        displayName: trimmedName,
        username: username.trim() || undefined,
        bio: bio.trim(),
        avatarUrl,
      };

      const updatedUser = await updateProfile(payload, token);
      
      if (updatedUser) {
        updateUser(updatedUser);
        Alert.alert('Thành công', 'Hồ sơ của bạn đã được cập nhật.', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        Alert.alert('Lỗi', 'Cập nhật thất bại. Vui lòng thử lại.');
      }
    } catch (error: any) {
      console.error('Update profile error:', error);
      const msg = error?.response?.data?.message || 'Có lỗi xảy ra.';
      if (msg === 'Username already taken') {
        Alert.alert('Lỗi', 'Tên người dùng đã tồn tại.');
      } else if (msg === 'Invalid username') {
        Alert.alert('Lỗi', 'Tên người dùng không hợp lệ (chỉ gồm chữ cái, số, dấu gạch dưới).');
      } else {
        Alert.alert('Lỗi', msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-[#F8FAFF] dark:bg-slate-950">
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <View className="flex-1">
            {/* Header */}
            <View className="px-4 h-[68px] bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex-row items-center">
              <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 items-center justify-center mr-2 rounded-xl bg-slate-50 dark:bg-slate-800" disabled={isSubmitting}>
                <ChevronLeft size={24} color={isDark ? "#ffffff" : "#0f172a"} />
              </TouchableOpacity>
              <AppText variant="heading" weight="bold" className="text-[18px] text-slate-900 dark:text-white flex-1 text-center pr-2">
                Chỉnh sửa hồ sơ
              </AppText>
              <TouchableOpacity onPress={handleSave} disabled={isSubmitting} className="w-14 items-end justify-center">
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#8670ff" />
                ) : (
                  <AppText weight="bold" className="text-[#8670ff] text-base">Lưu</AppText>
                )}
              </TouchableOpacity>
            </View>

            <ScrollView 
              showsVerticalScrollIndicator={false} 
              className="flex-1"
              contentContainerStyle={{ paddingBottom: 48 }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
            >
              {/* Avatar Editor */}
              <View className="items-center mt-[32px] mb-2">
                <TouchableOpacity onPress={pickImage} disabled={isSubmitting} className="relative">
                  <View className="items-center justify-center rounded-full border-[4px] border-white dark:border-slate-900 shadow-sm">
                    <UserAvatar 
                      src={avatarUri} 
                      name={displayName} 
                      size={124} 
                      showCrown={false}
                    />
                  </View>
                  <View className="absolute bottom-0 right-0 bg-[#8670ff] w-11 h-11 rounded-full items-center justify-center border-[3px] border-white dark:border-slate-950 shadow-sm">
                    <Camera size={20} color="#ffffff" />
                  </View>
                </TouchableOpacity>
                <AppText weight="semiBold" className="text-sm text-slate-500 dark:text-slate-400 mt-[14px]">
                  Nhấn để thay đổi ảnh đại diện
                </AppText>
              </View>

              {/* Form Container */}
              <View className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-100 dark:border-slate-800 px-6 py-6 mx-5 mt-[28px] shadow-sm">
                
                <ProfileEditField 
                  label="Tên hiển thị"
                  required
                  icon={User}
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Nhập tên hiển thị"
                  editable={!isSubmitting}
                  isDark={isDark}
                />

                <ProfileEditField 
                  label="Tên người dùng"
                  icon={AtSign}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="VD: cookink_chef"
                  editable={!isSubmitting}
                  isDark={isDark}
                  autoCapitalize="none"
                />

                <ProfileEditField 
                  label="Tiểu sử"
                  icon={AlignLeft}
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Giới thiệu đôi nét về bạn..."
                  editable={!isSubmitting}
                  isDark={isDark}
                  multiline
                  textAlignVertical="top"
                />

                <ProfileEditField 
                  label="Email"
                  icon={Mail}
                  value={user.email}
                  editable={false}
                  isDark={isDark}
                  helperText="Email không thể thay đổi lúc này."
                />

              </View>

              {/* Bottom Sticky-like Button */}
              <TouchableOpacity
                onPress={handleSave}
                disabled={isSubmitting}
                className="mx-5 mt-8 h-[56px] rounded-[20px] bg-[#5146E8] flex-row items-center justify-center shadow-md shadow-indigo-200 dark:shadow-none"
                style={{ opacity: isSubmitting ? 0.7 : 1 }}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" className="mr-2" />
                ) : (
                  <Save size={20} color="#fff" className="mr-2" />
                )}
                <AppText weight="bold" className="text-white text-[16px]">
                  {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                </AppText>
              </TouchableOpacity>
            </ScrollView>
          </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

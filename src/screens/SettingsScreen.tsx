// File: src/screens/SettingsScreen.tsx
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Switch,
  Alert,
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import useWallet from '../hooks/useWalletConnect';

type RootStackParamList = {
  MainTabs: undefined;
  About: undefined;
  PrivacyPolicy: undefined;
  TermsOfService: undefined;
};

type SettingsScreenNavigationProp =
  NativeStackNavigationProp<RootStackParamList>;

interface SettingsScreenProps {
  onWalletDisconnected: () => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onWalletDisconnected,
}) => {
  const navigation = useNavigation<SettingsScreenNavigationProp>();
  const { disconnect, loading, address, connected } = useWallet();

  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [biometricAuth, setBiometricAuth] = useState(false);

  // ✅ Sử dụng useMemo để ổn định dữ liệu sections
  const settingsSections = useMemo(
    () => [
      {
        title: 'TÀI KHOẢN',
        items: [
          {
            icon: '👤',
            title: 'Thông tin ví',
            subtitle: connected
              ? `${address?.slice(0, 8)}...${address?.slice(-6)}`
              : 'Chưa kết nối',
            type: 'info' as const,
            onPress: () => {},
          },
          {
            icon: '🔄',
            title: 'Đồng bộ dữ liệu',
            subtitle: 'Cập nhật dữ liệu mới nhất',
            type: 'action' as const,
            onPress: () => Alert.alert('Thông báo', 'Đang đồng bộ dữ liệu...'),
          },
        ],
      },
      {
        title: 'CÀI ĐẶT ỨNG DỤNG',
        items: [
          {
            icon: '🔔',
            title: 'Thông báo',
            subtitle: 'Nhận thông báo quan trọng',
            type: 'toggle' as const,
            value: notifications,
            onValueChange: setNotifications,
          },
          {
            icon: '🌙',
            title: 'Chế độ tối',
            subtitle: 'Giao diện tối',
            type: 'toggle' as const,
            value: darkMode,
            onValueChange: setDarkMode,
          },
          {
            icon: '🔐',
            title: 'Xác thực sinh trắc học',
            subtitle: 'Đăng nhập bằng vân tay/face ID',
            type: 'toggle' as const,
            value: biometricAuth,
            onValueChange: setBiometricAuth,
          },
        ],
      },
      {
        title: 'HỖ TRỢ',
        items: [
          {
            icon: '📖',
            title: 'Hướng dẫn sử dụng',
            subtitle: 'Cách sử dụng ứng dụng',
            type: 'action' as const,
            onPress: () => navigation.navigate('About' as never),
          },
          {
            icon: '🛡️',
            title: 'Chính sách bảo mật',
            subtitle: 'Quyền riêng tư và bảo mật',
            type: 'action' as const,
            onPress: () => navigation.navigate('PrivacyPolicy' as never),
          },
          {
            icon: '📝',
            title: 'Điều khoản dịch vụ',
            subtitle: 'Điều khoản sử dụng',
            type: 'action' as const,
            onPress: () => navigation.navigate('TermsOfService' as never),
          },
          {
            icon: '📧',
            title: 'Liên hệ hỗ trợ',
            subtitle: 'Admin@gmail.com',
            type: 'action' as const,
            onPress: () =>
              Linking.openURL('mailto:pionegametrace@support.com?subject=Hỗ trợ ứng dụng'),
          },
          {
            icon: '⭐',
            title: 'Đánh giá ứng dụng',
            subtitle: 'Đánh giá trên App Store',
            type: 'action' as const,
            onPress: () =>
              Alert.alert(
                'Đánh giá ứng dụng',
                'Cảm ơn bạn đã sử dụng ứng dụng!',
              ),
          },
        ],
      },
      {
        title: 'THÔNG TIN ỨNG DỤNG',
        items: [
          {
            icon: 'ℹ️',
            title: 'Phiên bản',
            subtitle: '1.0.0',
            type: 'info' as const,
            onPress: () => {},
          },
          {
            icon: '🏢',
            title: 'Nhà phát triển',
            subtitle: 'PioneerZero Chain Team', // ✅ Đã sửa thành tên khác
            type: 'info' as const,
            onPress: () => {},
          },
        ],
      },
    ],
    [connected, address, notifications, darkMode, biometricAuth, navigation],
  );

  const handleLogout = async () => {
    Alert.alert('Xác nhận đăng xuất', 'Bạn có chắc chắn muốn đăng xuất?', [
      {
        text: 'Hủy',
        style: 'cancel',
      },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          try {
            await disconnect();
            onWalletDisconnected();
          } catch (err) {
            console.error('Logout failed:', err);
            Alert.alert('Lỗi', 'Đăng xuất thất bại. Vui lòng thử lại.');
          }
        },
      },
    ]);
  };

  // ✅ Đảm bảo component luôn render cùng structure
  const SettingItem = React.memo(
    ({ item, isLast }: { item: any; isLast: boolean }) => (
      <TouchableOpacity
        style={[styles.settingItem, isLast && styles.lastItem]}
        onPress={item.type !== 'toggle' ? item.onPress : undefined}
        disabled={item.type === 'info'}
      >
        <View style={styles.settingLeft}>
          <Text style={styles.settingIcon}>{item.icon}</Text>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>{item.title}</Text>
            <Text style={styles.settingSubtitle}>{item.subtitle}</Text>
          </View>
        </View>

        {item.type === 'toggle' && (
          <Switch
            value={item.value}
            onValueChange={item.onValueChange}
            trackColor={{ false: '#D1D5DB', true: '#10B981' }}
            thumbColor={item.value ? '#FFFFFF' : '#FFFFFF'}
          />
        )}

        {item.type === 'action' && <Text style={styles.chevron}>›</Text>}

        {item.type === 'info' && (
          <Text style={styles.infoText}>{item.subtitle}</Text>
        )}
      </TouchableOpacity>
    ),
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header - Luôn render */}
      <View style={styles.header}>
        <Text style={styles.title}>Cài Đặt</Text>
        <Text style={styles.subtitle}>
          Quản lý cài đặt ứng dụng và tài khoản của bạn
        </Text>
      </View>

      {/* Settings Sections - Luôn render tất cả sections */}
      {settingsSections.map((section, sectionIndex) => (
        <View key={sectionIndex} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={styles.sectionContent}>
            {section.items.map((item, itemIndex) => (
              <SettingItem
                key={itemIndex}
                item={item}
                isLast={itemIndex === section.items.length - 1}
              />
            ))}
          </View>
        </View>
      ))}

      {/* Logout Button - Luôn render */}
      <View style={styles.logoutSection}>
        <TouchableOpacity
          style={[styles.logoutButton, loading && styles.logoutButtonDisabled]}
          onPress={handleLogout}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Text style={styles.logoutIcon}>🚪</Text>
              <Text style={styles.logoutText}>Đăng xuất</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footerText}>
          Game Provenance App v1.0.0{'\n'}
          Blockchain Game Management Platform
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 22,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  lastItem: {
    borderBottomWidth: 0,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    fontSize: 20,
    marginRight: 12,
    width: 24,
    textAlign: 'center',
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  chevron: {
    fontSize: 18,
    color: '#9CA3AF',
    fontWeight: 'bold',
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'monospace',
  },
  logoutSection: {
    padding: 20,
    marginTop: 20,
    marginBottom: 40,
    alignItems: 'center',
  },
  logoutButton: {
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: '100%',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  logoutButtonDisabled: {
    backgroundColor: '#FCA5A5',
    shadowOpacity: 0.1,
  },
  logoutIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  logoutText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 18,
  },
});

export default SettingsScreen;

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const AboutScreen: React.FC = () => {
  const navigation = useNavigation();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Hướng Dẫn Sử Dụng</Text>
        <Text style={styles.subtitle}>
          Hệ thống truy xuất nguồn gốc tài khoản game
        </Text>
      </View>

      <View style={styles.content}>
        {/* Quy trình làm việc */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎯 Quy Trình Làm Việc</Text>
          <View style={styles.step}>
            <Text style={styles.stepNumber}>1</Text>
            <Text style={styles.stepText}>
              Đăng ký Studio để quản lý game của bạn
            </Text>
          </View>
          <View style={styles.step}>
            <Text style={styles.stepNumber}>2</Text>
            <Text style={styles.stepText}>
              Tạo Game Registry cho từng tựa game
            </Text>
          </View>
          <View style={styles.step}>
            <Text style={styles.stepNumber}>3</Text>
            <Text style={styles.stepText}>
              Thêm tài khoản game vào hệ thống
            </Text>
          </View>
          <View style={styles.step}>
            <Text style={styles.stepNumber}>4</Text>
            <Text style={styles.stepText}>
              Theo dõi trạng thái và quy trình xử lý
            </Text>
          </View>
        </View>

        {/* Tính năng chính */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🚀 Tính Năng Chính</Text>
          <View style={styles.feature}>
            <Text style={styles.featureIcon}>🏢</Text>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Quản lý Studio</Text>
              <Text style={styles.featureDesc}>
                Đăng ký và quản lý thông tin studio game
              </Text>
            </View>
          </View>
          <View style={styles.feature}>
            <Text style={styles.featureIcon}>🎮</Text>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Game Registry</Text>
              <Text style={styles.featureDesc}>
                Tạo registry riêng cho từng tựa game
              </Text>
            </View>
          </View>
          <View style={styles.feature}>
            <Text style={styles.featureIcon}>👥</Text>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Quản lý Tài khoản</Text>
              <Text style={styles.featureDesc}>
                Thêm và theo dõi tài khoản game
              </Text>
            </View>
          </View>
          <View style={styles.feature}>
            <Text style={styles.featureIcon}>🛡️</Text>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Phân quyền</Text>
              <Text style={styles.featureDesc}>
                Quản lý vai trò Admin, Manager, Auditor
              </Text>
            </View>
          </View>
        </View>

        {/* Lợi ích blockchain */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔗 Lợi Ích Blockchain</Text>
          <Text style={styles.benefit}>
            • Minh bạch: Mọi thay đổi được ghi lại vĩnh viễn
          </Text>
          <Text style={styles.benefit}>
            • Bảo mật: Dữ liệu được bảo vệ bởi công nghệ blockchain
          </Text>
          <Text style={styles.benefit}>
            • Truy xuất nguồn gốc: Theo dõi toàn bộ lịch sử tài khoản
          </Text>
          <Text style={styles.benefit}>
            • Không thể sửa đổi: Dữ liệu một khi đã ghi không thể thay đổi
          </Text>
        </View>

        {/* Hỗ trợ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📞 Hỗ Trợ</Text>
          <Text style={styles.supportText}>
            Nếu bạn cần hỗ trợ kỹ thuật hoặc có câu hỏi về hệ thống, vui lòng
            liên hệ:
          </Text>
          <Text style={styles.contact}>
            📧 Email: pionegametrace@support.com
          </Text>
          <Text style={styles.contact}>🌐 Website: pionegametrace.com</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backButtonText}>← Quay lại</Text>
      </TouchableOpacity>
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
  content: {
    padding: 20,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#6366F1',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: 'bold',
    marginRight: 12,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 2,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  benefit: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    lineHeight: 20,
  },
  supportText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  contact: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '500',
  },
  backButton: {
    backgroundColor: '#6366F1',
    margin: 20,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default AboutScreen;

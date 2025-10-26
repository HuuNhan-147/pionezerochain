import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const PrivacyPolicyScreen: React.FC = () => {
  const navigation = useNavigation();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Chính Sách Bảo Mật</Text>
        <Text style={styles.subtitle}>Bảo vệ thông tin và quyền riêng tư của bạn</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📋 Thu Thập Thông Tin</Text>
          <Text style={styles.text}>
            Hệ thống Pione Game Trace thu thập và lưu trữ các thông tin sau trên blockchain:
          </Text>
          <Text style={styles.listItem}>• Địa chỉ ví Pione của người dùng</Text>
          <Text style={styles.listItem}>• Thông tin studio và game registry</Text>
          <Text style={styles.listItem}>• Dữ liệu tài khoản game và lịch sử thay đổi</Text>
          <Text style={styles.listItem}>• Phân quyền và vai trò trong hệ thống</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔐 Bảo Mật Blockchain</Text>
          <Text style={styles.text}>
            Tất cả dữ liệu được lưu trữ trên blockchain với các tính năng bảo mật:
          </Text>
          <Text style={styles.listItem}>• Dữ liệu không thể sửa đổi sau khi ghi</Text>
          <Text style={styles.listItem}>• Minh bạch và có thể kiểm chứng</Text>
          <Text style={styles.listItem}>• Bảo vệ bằng mật mã học tiên tiến</Text>
          <Text style={styles.listItem}>• Quyền truy cập được kiểm soát chặt chẽ</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👁️ Quyền Riêng Tư</Text>
          <Text style={styles.text}>
            Chúng tôi tôn trọng quyền riêng tư của bạn:
          </Text>
          <Text style={styles.listItem}>• Địa chỉ ví là thông tin công khai trên blockchain</Text>
          <Text style={styles.listItem}>• Dữ liệu nhạy cảm được mã hóa khi cần thiết</Text>
          <Text style={styles.listItem}>• Bạn có toàn quyền kiểm soát dữ liệu của mình</Text>
          <Text style={styles.listItem}>• Có thể xóa tài khoản khỏi hệ thống (deactivate)</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔄 Chia Sẻ Thông Tin</Text>
          <Text style={styles.text}>
            Thông tin của bạn có thể được chia sẻ trong các trường hợp:
          </Text>
          <Text style={styles.listItem}>• Các bên được ủy quyền (Auditor, Manager)</Text>
          <Text style={styles.listItem}>• Theo yêu cầu pháp lý hợp lệ</Text>
          <Text style={styles.listItem}>• Để bảo vệ quyền và tài sản của hệ thống</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚖️ Tuân Thủ Pháp Luật</Text>
          <Text style={styles.text}>
            Hệ thống tuân thủ các quy định về bảo vệ dữ liệu và hoạt động minh bạch.
            Chúng tôi cam kết duy trì các tiêu chuẩn bảo mật cao nhất.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📞 Liên Hệ</Text>
          <Text style={styles.text}>
            Nếu bạn có câu hỏi về chính sách bảo mật, vui lòng liên hệ:
          </Text>
          <Text style={styles.contact}>📧 pionegametrace@privacy.com</Text>
          <Text style={styles.update}>Cập nhật lần cuối: Tháng 10, 2025</Text>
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
  text: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  listItem: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    marginLeft: 8,
    lineHeight: 20,
  },
  contact: {
    fontSize: 14,
    color: '#6366F1',
    fontWeight: '500',
    marginBottom: 8,
  },
  update: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
    marginTop: 8,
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

export default PrivacyPolicyScreen;
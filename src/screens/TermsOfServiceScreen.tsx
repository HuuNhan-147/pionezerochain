import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const TermsOfServiceScreen: React.FC = () => {
  const navigation = useNavigation();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Điều Khoản Dịch Vụ</Text>
        <Text style={styles.subtitle}>Điều khoản sử dụng hệ thống Pione Game Trace</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📝 Chấp Nhận Điều Khoản</Text>
          <Text style={styles.text}>
            Bằng cách sử dụng hệ thống Game Provenance, bạn đồng ý với các điều khoản sau.
            Vui lòng đọc kỹ trước khi sử dụng dịch vụ.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎮 Mục Đích Sử Dụng</Text>
          <Text style={styles.text}>
            Hệ thống được thiết kế để quản lý và truy xuất nguồn gốc tài khoản game trên blockchain.
            Bạn cam kết sử dụng dịch vụ cho mục đích hợp pháp.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚡ Trách Nhiệm Người Dùng</Text>
          <Text style={styles.listItem}>• Bảo mật private key và thông tin đăng nhập</Text>
          <Text style={styles.listItem}>• Chịu trách nhiệm về mọi giao dịch từ ví của bạn</Text>
          <Text style={styles.listItem}>• Không sử dụng hệ thống cho mục đích bất hợp pháp</Text>
          <Text style={styles.listItem}>• Tuân thủ các quy định về phân quyền và quản lý</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔧 Quyền Hạn Của Hệ Thống</Text>
          <Text style={styles.listItem}>• Từ chối dịch vụ cho các hành vi vi phạm</Text>
          <Text style={styles.listItem}>• Cập nhật và bảo trì hệ thống khi cần thiết</Text>
          <Text style={styles.listItem}>• Thu thập dữ liệu để cải thiện dịch vụ</Text>
          <Text style={styles.listItem}>• Hợp tác với cơ quan pháp luật khi được yêu cầu</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💰 Phí Và Thanh Toán</Text>
          <Text style={styles.text}>
            Sử dụng hệ thống có thể yêu cầu thanh toán phí gas network cho các giao dịch blockchain.
            Người dùng chịu trách nhiệm về mọi chi phí phát sinh.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚠️ Từ Chối Trách Nhiệm</Text>
          <Text style={styles.text}>
            Hệ thống được cung cấp "nguyên trạng". Chúng tôi không chịu trách nhiệm cho:
          </Text>
          <Text style={styles.listItem}>• Mất mát dữ liệu do lỗi người dùng</Text>
          <Text style={styles.listItem}>• Thiệt hại từ việc mất private key</Text>
          <Text style={styles.listItem}>• Các vấn đề kỹ thuật của mạng blockchain</Text>
          <Text style={styles.listItem}>• Hành vi sử dụng trái phép của bên thứ ba</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📄 Sở Hữu Trí Tuệ</Text>
          <Text style={styles.text}>
            Tất cả các quyền sở hữu trí tuệ liên quan đến hệ thống thuộc về Game Provenance.
            Bạn được cấp quyền sử dụng giới hạn cho mục đích cá nhân và thương mại hợp pháp.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔄 Thay Đổi Điều Khoản</Text>
          <Text style={styles.text}>
            Chúng tôi có quyền cập nhật các điều khoản này. Người dùng sẽ được thông báo
            về các thay đổi quan trọng. Việc tiếp tục sử dụng dịch vụ đồng nghĩa với việc
            chấp nhận các điều khoản mới.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📞 Giải Quyết Tranh Chấp</Text>
          <Text style={styles.text}>
            Mọi tranh chấp sẽ được giải quyết thông qua thương lượng. Nếu không đạt được
            thỏa thuận, vụ việc sẽ được giải quyết theo pháp luật hiện hành.
          </Text>
          <Text style={styles.contact}>📧 pionegametrace@legal.com</Text>
          <Text style={styles.update}>Có hiệu lực từ: Tháng 10, 2025</Text>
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

export default TermsOfServiceScreen;
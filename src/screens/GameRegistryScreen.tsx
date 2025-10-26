import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useGameFactory } from '../hooks/useGameFactory';
type RootStackParamList = {
  MainTabs: undefined;
  StudioManagement: undefined;
  GameRegistry: undefined;
  ManageAccounts: {
    registryAddress: string;
    studioName: string;
    gameName: string;
  };
};

type GameRegistryScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'GameRegistry'
>;

interface GameRegistryInfo {
  name: string;
  description: string;
  studioId: string;
  createdAt: number;
}

export default function GameRegistryScreen() {
  const navigation = useNavigation<GameRegistryScreenNavigationProp>();
  const {
    createGameRegistry,
    getGameRegistries,
    getGameRegistryInfo,
    loading,
    error,
    getMyStudios,
    clearError,
  } = useGameFactory();

  const [studios, setStudios] = useState<string[]>([]);
  const [gameRegistries, setGameRegistries] = useState<
    { address: string; info: GameRegistryInfo }[]
  >([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStudio, setSelectedStudio] = useState<string>('');

  const [formData, setFormData] = useState({
    studioName: '',
    gameName: '',
    description: '',
  });

  /**
   * ✅ Fetch studios mà user có quyền (được memo hóa bằng useCallback)
   */
  const fetchUserStudios = useCallback(async () => {
    try {
      // ✅ THAY THẾ mock data bằng real data từ hook
      const myStudios = await getMyStudios();

      // Lọc chỉ các studio đã đăng ký và có tên
      const validStudios = myStudios
        .filter(studio => studio.isRegistered && studio.name)
        .map(studio => studio.name);

      setStudios(validStudios);

      // Tự động chọn studio đầu tiên
      if (validStudios.length > 0 && !selectedStudio) {
        setSelectedStudio(validStudios[0]);
        setFormData(prev => ({ ...prev, studioName: validStudios[0] }));
      }
    } catch (error) {
      console.error('Error fetching studios:', error);
      // ✅ Xử lý trường hợp không có studio nào
      if (
        error instanceof Error &&
        error.message.includes('No studios found')
      ) {
        setStudios([]);
        Alert.alert(
          'Thông báo',
          'Bạn chưa có studio nào. Vui lòng tạo studio trước.',
        );
      } else {
        Alert.alert('Lỗi', 'Không thể tải danh sách studio');
      }
    }
  }, [selectedStudio, getMyStudios]); // ✅ Thêm getMyStudios vào dependencies

  /**
   * ✅ Fetch game registries của studio (memo hóa)
   */
  const fetchGameRegistries = useCallback(
  async (studioName: string) => {
    if (!studioName) return;

    try {
      setRefreshing(true);
      const registryAddresses = await getGameRegistries(studioName);

      // Lấy thông tin chi tiết cho từng registry
      const registriesWithInfo = await Promise.all(
        registryAddresses.map(async (address: string) => {
          try {
            const info = await getGameRegistryInfo(studioName, address);
            
            // ✅ SỬA: Đảm bảo có fallback values
            return {
              address,
              info: {
                name: info?.name || `Game ${address.slice(2, 8)}`,
                description: info?.description || '',
                studioId: info?.studioId || studioName,
                createdAt: info?.createdAt || Date.now(),
              },
            };
          } catch (err) {
            console.error(`Error fetching info for ${address}:`, err);
            // ✅ SỬA: Trả về thông tin mặc định khi có lỗi
            return {
              address,
              info: {
                name: `Game ${address.slice(2, 8)}`,
                description: 'Game registry contract',
                studioId: studioName,
                createdAt: Date.now(),
              },
            };
          }
        }),
      );

      setGameRegistries(registriesWithInfo);
    } catch (error) {
      console.error('Error fetching game registries:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách game registry');
    } finally {
      setRefreshing(false);
    }
  },
  [getGameRegistries, getGameRegistryInfo],
);

  /**
   * ✅ Chạy fetch studios khi component mount
   */
  useEffect(() => {
    fetchUserStudios();
  }, [fetchUserStudios]);

  /**
   * ✅ Xử lý lỗi chung
   */
  useEffect(() => {
    if (error) {
      Alert.alert('Lỗi', error);
      clearError();
    }
  }, [error, clearError]);

  /**
   * ✅ Khi studio thay đổi thì fetch lại registries
   */
  useEffect(() => {
    if (selectedStudio) {
      fetchGameRegistries(selectedStudio);
    }
  }, [selectedStudio, fetchGameRegistries]);
  const handleCreateRegistry = async () => {
    if (!formData.studioName || !formData.gameName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin studio và tên game');
      return;
    }

    if (formData.gameName.trim().length < 2) {
      Alert.alert('Lỗi', 'Tên game phải có ít nhất 2 ký tự');
      return;
    }

    try {
      const registryAddress = await createGameRegistry(
        formData.studioName,
        formData.gameName.trim(),
        formData.description.trim(),
      );

      Alert.alert(
        'Thành công!',
        `Game Registry đã được tạo thành công!\n\nĐịa chỉ: ${registryAddress}`,
        [
          {
            text: 'Quản lý Accounts',
            onPress: () =>
              navigation.navigate('ManageAccounts', {
                registryAddress,
                studioName: formData.studioName,
                gameName: formData.gameName.trim(),
              }),
          },
          {
            text: 'Tiếp tục',
            onPress: () => {
              setFormData(prev => ({
                ...prev,
                gameName: '',
                description: '',
              }));
              // Refresh danh sách
              fetchGameRegistries(formData.studioName);
            },
          },
        ],
      );
    } catch (err: any) {
      const errorMessage = err.message || 'Có lỗi xảy ra khi tạo game registry';
      Alert.alert('Lỗi', errorMessage);
    }
  };

  const handleStudioChange = (studioName: string) => {
    setSelectedStudio(studioName);
    setFormData(prev => ({ ...prev, studioName }));
  };

  const handleNavigateToAccounts = (
    registryAddress: string,
    gameName: string,
  ) => {
    navigation.navigate('ManageAccounts', {
      registryAddress,
      studioName: selectedStudio,
      gameName,
    });
  };

  const onRefresh = () => {
    if (selectedStudio) {
      fetchGameRegistries(selectedStudio);
    }
  };

  const formatAddress = (address: string) => {
    if (!address) return 'N/A';
    return `${address.slice(0, 8)}...${address.slice(-6)}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('vi-VN');
  };

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#6366F1']}
          tintColor="#6366F1"
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Game Registry Management</Text>
        <Text style={styles.subtitle}>
          Tạo và quản lý game registry trên blockchain
        </Text>
      </View>

      {/* Creation Form */}
      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>Tạo Game Registry Mới</Text>

        {/* Studio Selection */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Chọn Studio *</Text>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#6366F1" />
              <Text style={styles.loadingText}>Đang tải studios...</Text>
            </View>
          ) : studios.length === 0 ? (
            <View style={styles.emptyStudiosContainer}>
              <Text style={styles.emptyStudiosText}>
                Bạn chưa có studio nào. Vui lòng tạo studio trước.
              </Text>
              <TouchableOpacity
                style={styles.createStudioButton}
                onPress={() => navigation.navigate('StudioManagement' as never)}
              >
                <Text style={styles.createStudioButtonText}>
                  Đến quản lý Studio
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.studioScrollView}
              contentContainerStyle={styles.studioContentContainer}
            >
              {studios.map((studio, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.studioChip,
                    selectedStudio === studio && styles.studioChipSelected,
                  ]}
                  onPress={() => handleStudioChange(studio)}
                >
                  <Text
                    style={[
                      styles.studioChipText,
                      selectedStudio === studio &&
                        styles.studioChipTextSelected,
                    ]}
                  >
                    {studio}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Game Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Tên Game *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Nhập tên game của bạn"
            placeholderTextColor="#9CA3AF"
            value={formData.gameName}
            onChangeText={text =>
              setFormData(prev => ({ ...prev, gameName: text }))
            }
            maxLength={50}
          />
        </View>

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Mô tả Game</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            placeholder="Mô tả về game của bạn..."
            placeholderTextColor="#9CA3AF"
            value={formData.description}
            onChangeText={text =>
              setFormData(prev => ({ ...prev, description: text }))
            }
            multiline
            numberOfLines={3}
            maxLength={200}
          />
          <Text style={styles.charCount}>
            {formData.description.length}/200 ký tự
          </Text>
        </View>

        {/* Create Button */}
        <TouchableOpacity
          style={[
            styles.createButton,
            (!formData.studioName ||
              !formData.gameName.trim() ||
              loading ||
              studios.length === 0) &&
              styles.createButtonDisabled,
          ]}
          onPress={handleCreateRegistry}
          disabled={
            !formData.studioName ||
            !formData.gameName.trim() ||
            loading ||
            studios.length === 0
          }
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.createButtonText}>
              {studios.length === 0 ? 'Cần có Studio' : 'Tạo Game Registry'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Existing Registries */}
      <View style={styles.registriesSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Game Registries {selectedStudio && `- ${selectedStudio}`}
          </Text>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
            <Text style={styles.refreshButtonText}>⟳</Text>
          </TouchableOpacity>
        </View>

        {gameRegistries.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              {selectedStudio
                ? 'Chưa có game registry nào'
                : 'Chọn studio để xem game registries'}
            </Text>
            <Text style={styles.emptyStateSubtext}>
              {selectedStudio
                ? 'Tạo registry đầu tiên cho studio của bạn'
                : 'Vui lòng chọn một studio từ danh sách trên'}
            </Text>
          </View>
        ) : (
          <View style={styles.registryList}>
            {gameRegistries.map((registry, index) => (
              <View key={registry.address} style={styles.registryCard}>
                <View style={styles.registryHeader}>
                  <View style={styles.registryIndex}>
                    <Text style={styles.registryIndexText}>#{index + 1}</Text>
                  </View>
                  <View style={styles.registryInfo}>
                    <Text style={styles.registryName}>
                      {registry.info.name}
                    </Text>
                    <Text style={styles.registryDescription} numberOfLines={2}>
                      {registry.info.description || 'Không có mô tả'}
                    </Text>
                    <Text style={styles.registryAddress}>
                      {formatAddress(registry.address)}
                    </Text>
                    <Text style={styles.registryDate}>
                      Tạo ngày: {formatDate(registry.info.createdAt)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.viewButton}
                  onPress={() =>
                    handleNavigateToAccounts(
                      registry.address,
                      registry.info.name,
                    )
                  }
                >
                  <Text style={styles.viewButtonText}>Quản lý Accounts</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Info Section */}
      <View style={styles.infoSection}>
        <Text style={styles.infoTitle}>Game Registry là gì?</Text>
        <Text style={styles.infoText}>
          • Mỗi game registry là một smart contract riêng biệt{'\n'}• Quản lý
          tất cả tài khoản player của game{'\n'}• Theo dõi trạng thái và lịch sử
          tài khoản{'\n'}• Hỗ trợ phân quyền manager và auditor{'\n'}• Ghi lại
          lịch sử provenance cho từng account
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    lineHeight: 20,
  },
  formSection: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
    color: '#1E293B',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  charCount: {
    textAlign: 'right',
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  studioScrollView: {
    marginHorizontal: -5,
  },
  studioContentContainer: {
    paddingHorizontal: 5,
  },
  studioChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  studioChipSelected: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  studioChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  studioChipTextSelected: {
    color: '#FFFFFF',
  },
  createButton: {
    backgroundColor: '#6366F1',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  createButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  registriesSection: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  refreshButton: {
    padding: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
  refreshButtonText: {
    fontSize: 18,
    color: '#6366F1',
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
  },
  registryList: {
    marginTop: 8,
  },
  registryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  registryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  registryIndex: {
    backgroundColor: '#E0E7FF',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 12,
    minWidth: 30,
    alignItems: 'center',
  },
  registryIndexText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6366F1',
  },
  registryInfo: {
    flex: 1,
  },
  registryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 4,
  },
  registryDescription: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 6,
    lineHeight: 18,
  },
  registryAddress: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#64748B',
    marginBottom: 2,
  },
  registryDate: {
    fontSize: 11,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  viewButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#E0E7FF',
    borderRadius: 6,
    marginLeft: 12,
  },
  viewButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6366F1',
  },
  infoSection: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginBottom: 24,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  loadingText: {
    marginLeft: 8,
    color: '#6B7280',
    fontSize: 14,
  },
  emptyStudiosContainer: {
    padding: 16,
    backgroundColor: '#FEF3F2',
    borderRadius: 8,
    alignItems: 'center',
  },
  emptyStudiosText: {
    color: '#B91C1C',
    textAlign: 'center',
    marginBottom: 12,
    fontSize: 14,
  },
  createStudioButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  createStudioButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

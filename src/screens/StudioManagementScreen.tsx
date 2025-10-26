// File: src/screens/StudioManagementScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  TextInput, 
  ScrollView, 
  Alert,
  ActivityIndicator,
  RefreshControl 
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useGameFactory } from '../hooks/useGameFactory';
import { StudioInfo } from '../types/studio';
import useWallet from '../hooks/useWalletConnect';

type RootStackParamList = {
  StudioManagement: undefined;
  GameRegistry: { studioName: string };
};

type StudioManagementNavigationProp = NativeStackNavigationProp<RootStackParamList, 'StudioManagement'>;

export default function StudioManagementScreen() {
  const navigation = useNavigation<StudioManagementNavigationProp>();
  const { address } = useWallet();
  const {
    registerStudio,
    getStudioInfo,
    getMyStudios,
    getAllStudios,
    modifyStudio,
    deactivateStudio,
    loading,
    error,
    clearError
  } = useGameFactory();

  const [activeTab, setActiveTab] = useState<'register' | 'my-studios' | 'all-studios'>('register');
  const [studioName, setStudioName] = useState('');
  const [studioWallet, setStudioWallet] = useState('');
  const [myStudios, setMyStudios] = useState<StudioInfo[]>([]);
  const [allStudios, setAllStudios] = useState<StudioInfo[]>([]);
  const [selectedStudio, setSelectedStudio] = useState<StudioInfo | null>(null);
  const [searchStudioName, setSearchStudioName] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [modifyMode, setModifyMode] = useState(false);
  const [newStudioName, setNewStudioName] = useState('');
  const [newStudioWallet, setNewStudioWallet] = useState('');
  const [dataLoading, setDataLoading] = useState(false);
  const [existingStudioNames, setExistingStudioNames] = useState<string[]>([]);

  // Xử lý lỗi
  useEffect(() => {
    if (error) {
      Alert.alert('Lỗi', error);
      clearError();
    }
  }, [error, clearError]);

const loadData = useCallback(async () => {
  if (!address) {
    console.log('Chưa kết nối ví, không thể load data');
    setMyStudios([]);
    setAllStudios([]);
    return;
  }

  setDataLoading(true);
  try {
    if (activeTab === 'my-studios') {
      try {
        const studios = await getMyStudios();
        setMyStudios(studios || []);
      } catch {
        console.log('Không có studio nào cho user này hoặc contract call failed');
        setMyStudios([]);
      }
    } else if (activeTab === 'all-studios') {
      try {
        const studios = await getAllStudios();
        setAllStudios(studios || []);
      } catch {
        console.log('Không có studio nào trong hệ thống hoặc contract call failed');
        setAllStudios([]);
      }
    }
  } catch {
    console.error('Unexpected error loading data');
    // Không hiển thị alert để tránh spam người dùng
  } finally {
    setDataLoading(false);
  }
}, [activeTab, getMyStudios, getAllStudios, address]);
  // Load dữ liệu khi màn hình được focus hoặc khi activeTab thay đổi
  useEffect(() => {
    loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );
useEffect(() => {
  const loadExistingStudioNames = async () => {
    try {
      const studios = await getAllStudios();
      const names = studios.map(studio => studio.name);
      setExistingStudioNames(names);
    } catch {
      console.log('Cannot load existing studio names');
    }
  };
  
  if (address) {
    loadExistingStudioNames();
  }
}, [address, getAllStudios]);
  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleRegisterStudio = async () => {
    if (!studioName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên studio');
      return;
    }

    if (!address) {
      Alert.alert('Lỗi', 'Vui lòng kết nối ví trước');
      return;
    }

    try {
      const studioId = await registerStudio(studioName, studioWallet || undefined);
      Alert.alert('Thành công', `Studio đã được đăng ký thành công!\nID: ${studioId}`);
      setStudioName('');
      setStudioWallet('');
      setActiveTab('my-studios');
      loadData();
    } catch (err: any) {
      Alert.alert('Lỗi', err.message);
    }
  };

  const handleSearchStudio = async () => {
    if (!searchStudioName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên studio để tìm kiếm');
      return;
    }

    try {
      const studioInfo = await getStudioInfo(searchStudioName);
      setSelectedStudio(studioInfo);
      setModifyMode(false);
    } catch (err: any) {
      if (err.code === 'CALL_EXCEPTION') {
        Alert.alert('Không tìm thấy', `Studio "${searchStudioName}" không tồn tại`);
      } else {
        Alert.alert('Lỗi', err.message);
      }
      setSelectedStudio(null);
    }
  };

  const handleCreateGameRegistry = (studio: StudioInfo) => {
    navigation.navigate('GameRegistry', { studioName: studio.name });
  };

  const handleDeactivateStudio = async (studio: StudioInfo) => {
    Alert.alert(
      'Xác nhận',
      `Bạn có chắc muốn hủy kích hoạt studio "${studio.name}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Đồng ý', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deactivateStudio(studio.name);
              Alert.alert('Thành công', 'Studio đã được hủy kích hoạt');
              setSelectedStudio(null);
              setSearchStudioName('');
              loadData();
            } catch (err: any) {
              Alert.alert('Lỗi', err.message);
            }
          }
        }
      ]
    );
  };

  const handleModifyStudio = async () => {
    if (!selectedStudio || !newStudioName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên studio mới');
      return;
    }

    try {
      await modifyStudio(selectedStudio.name, newStudioName, newStudioWallet || address || '');
      Alert.alert('Thành công', 'Studio đã được cập nhật thành công');
      setSelectedStudio(null);
      setModifyMode(false);
      setNewStudioName('');
      setNewStudioWallet('');
      loadData();
    } catch (err: any) {
      Alert.alert('Lỗi', err.message);
    }
  };

  const startModifyStudio = (studio: StudioInfo) => {
    setSelectedStudio(studio);
    setNewStudioName(studio.name);
    setNewStudioWallet(studio.wallet);
    setModifyMode(true);
  };

  const renderStudioCard = (studio: StudioInfo, showActions = true) => (
    <View key={studio.id} style={styles.studioCard}>
      <View style={styles.studioHeader}>
        <Text style={styles.studioName}>{studio.name}</Text>
        <View style={[styles.statusBadge, studio.isRegistered ? styles.activeBadge : styles.inactiveBadge]}>
          <Text style={styles.statusText}>
            {studio.isRegistered ? 'Đang hoạt động' : 'Đã hủy'}
          </Text>
        </View>
      </View>
      
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>ID:</Text>
        <Text style={styles.infoValue}>{studio.id}</Text>
      </View>
      
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Ví:</Text>
        <Text style={styles.infoValue}>{studio.wallet}</Text>
      </View>

      {showActions && studio.isRegistered && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.button, styles.smallButton, styles.primaryButton]}
            onPress={() => handleCreateGameRegistry(studio)}
          >
            <Text style={styles.buttonText}>Tạo Game</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.button, styles.smallButton, styles.secondaryButton]}
            onPress={() => startModifyStudio(studio)}
          >
            <Text style={styles.buttonText}>Chỉnh sửa</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.button, styles.smallButton, styles.dangerButton]}
            onPress={() => handleDeactivateStudio(studio)}
          >
            <Text style={styles.buttonText}>Hủy</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderContent = () => {
    if (!address) {
      return (
        <View style={styles.manageContainer}>
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔗</Text>
            <Text style={styles.emptyText}>Chưa kết nối ví</Text>
            <Text style={styles.emptySubtext}>
              Vui lòng kết nối ví để quản lý studio
            </Text>
          </View>
        </View>
      );
    }

   if (activeTab === 'register') {
  return (
    <View style={styles.formContainer}>
      <Text style={styles.formTitle}>Đăng ký Studio mới</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Tên Studio *</Text>
        <TextInput
          style={styles.input}
          value={studioName}
          onChangeText={setStudioName}
          placeholder="Nhập tên studio"
          placeholderTextColor="#9CA3AF"
        />
        {/* Thêm thông báo lỗi nếu studio đã tồn tại */}
        {studioName.trim() && existingStudioNames.includes(studioName) && (
          <Text style={styles.errorText}>⚠️ Tên studio đã tồn tại!</Text>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Địa chỉ Ví (Optional)</Text>
        <TextInput
          style={styles.input}
          value={studioWallet}
          onChangeText={setStudioWallet}
          placeholder="0x..."
          placeholderTextColor="#9CA3AF"
        />
        <Text style={styles.helperText}>
          Để trống để sử dụng ví hiện tại: {address ? `${address.slice(0, 10)}...` : 'Chưa kết nối'}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.button, 
          styles.primaryButton, 
          (loading || !studioName.trim() || existingStudioNames.includes(studioName)) && styles.buttonDisabled
        ]}
        onPress={handleRegisterStudio}
        disabled={loading || !studioName.trim() || existingStudioNames.includes(studioName)}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            {existingStudioNames.includes(studioName) ? 'Tên đã tồn tại' : 'Đăng ký Studio'}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

    if (activeTab === 'my-studios') {
      return (
        <View style={styles.manageContainer}>
          <Text style={styles.manageTitle}>Studio của tôi ({myStudios.length})</Text>
          
          {dataLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#6366F1" />
              <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
            </View>
          ) : myStudios.length > 0 ? (
            <View style={styles.studiosList}>
              {myStudios.map(studio => renderStudioCard(studio, true))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🏢</Text>
              <Text style={styles.emptyText}>Bạn chưa có studio nào</Text>
              <Text style={styles.emptySubtext}>
                Đăng ký studio mới để bắt đầu
              </Text>
            </View>
          )}
        </View>
      );
    }

    return (
      <View style={styles.manageContainer}>
        <Text style={styles.manageTitle}>Tất cả Studio ({allStudios.length})</Text>
        
        {/* Search Studio */}
        <View style={styles.searchSection}>
          <Text style={styles.label}>Tìm kiếm Studio</Text>
          <View style={styles.searchContainer}>
            <TextInput
              style={[styles.input, styles.searchInput]}
              value={searchStudioName}
              onChangeText={setSearchStudioName}
              placeholder="Nhập tên studio"
              placeholderTextColor="#9CA3AF"
            />
            <TouchableOpacity
              style={[styles.button, styles.searchButton]}
              onPress={handleSearchStudio}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Tìm</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Selected Studio Info */}
        {selectedStudio && (
          <View style={styles.selectedStudioCard}>
            <Text style={styles.selectedStudioTitle}>Studio được chọn</Text>
            {renderStudioCard(selectedStudio, false)}
            
            {modifyMode ? (
              <View style={styles.modifyForm}>
                <Text style={styles.modifyTitle}>Chỉnh sửa Studio</Text>
                <TextInput
                  style={styles.input}
                  value={newStudioName}
                  onChangeText={setNewStudioName}
                  placeholder="Tên studio mới"
                  placeholderTextColor="#9CA3AF"
                />
                <TextInput
                  style={styles.input}
                  value={newStudioWallet}
                  onChangeText={setNewStudioWallet}
                  placeholder="Ví mới (để trống nếu không đổi)"
                  placeholderTextColor="#9CA3AF"
                />
                <View style={styles.modifyActions}>
                  <TouchableOpacity
                    style={[styles.button, styles.secondaryButton]}
                    onPress={() => setModifyMode(false)}
                  >
                    <Text style={styles.buttonText}>Hủy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.primaryButton]}
                    onPress={handleModifyStudio}
                  >
                    <Text style={styles.buttonText}>Lưu</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.button, styles.primaryButton]}
                  onPress={() => startModifyStudio(selectedStudio)}
                >
                  <Text style={styles.buttonText}>Chỉnh sửa</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* All Studios List */}
        {dataLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
          </View>
        ) : (
          <View style={styles.studiosList}>
            {allStudios.map(studio => renderStudioCard(studio, false))}
          </View>
        )}

        {allStudios.length === 0 && !selectedStudio && !dataLoading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🏢</Text>
            <Text style={styles.emptyText}>Không có studio nào</Text>
            <Text style={styles.emptySubtext}>
              Hãy là người đầu tiên đăng ký studio
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Quản lý Studio</Text>
        <Text style={styles.subtitle}>Đăng ký và quản lý studio của bạn</Text>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'register' && styles.activeTab]}
          onPress={() => setActiveTab('register')}
        >
          <Text style={[styles.tabText, activeTab === 'register' && styles.activeTabText]}>
            Đăng ký
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'my-studios' && styles.activeTab]}
          onPress={() => setActiveTab('my-studios')}
        >
          <Text style={[styles.tabText, activeTab === 'my-studios' && styles.activeTabText]}>
            Studio của tôi
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'all-studios' && styles.activeTab]}
          onPress={() => setActiveTab('all-studios')}
        >
          <Text style={[styles.tabText, activeTab === 'all-studios' && styles.activeTabText]}>
            Tất cả Studio
          </Text>
        </TouchableOpacity>
      </View>

      {renderContent()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 40,
    paddingBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  activeTabText: {
    color: '#6366F1',
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 20,
  },
  manageContainer: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 20,
    minHeight: 300,
  },
  manageTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1F2937',
  },
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  smallButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    flex: 1,
    marginHorizontal: 4,
  },
  primaryButton: {
    backgroundColor: '#6366F1',
  },
  secondaryButton: {
    backgroundColor: '#6B7280',
  },
  successButton: {
    backgroundColor: '#10B981',
  },
  dangerButton: {
    backgroundColor: '#EF4444',
  },
  searchButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 20,
    marginLeft: 8,
    height: 50,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  searchSection: {
    marginBottom: 24,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
  },
  studioCard: {
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  studioHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  studioName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeBadge: {
    backgroundColor: '#D1FAE5',
  },
  inactiveBadge: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  infoValue: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 8,
  },
  studiosList: {
    marginTop: 16,
  },
  selectedStudioCard: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0EA5E9',
    marginBottom: 16,
  },
  selectedStudioTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0C4A6E',
    marginBottom: 12,
  },
  modifyForm: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  modifyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 12,
  },
  modifyActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
  },
  errorText: {
  color: '#EF4444',
  fontSize: 12,
  marginTop: 4,
  fontWeight: '500',
}
});
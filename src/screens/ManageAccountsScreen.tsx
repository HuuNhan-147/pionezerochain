// File: src/screens/ManageAccountsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ethers } from 'ethers';
import useRegistry, { AccountInfo } from '../hooks/useGameRegistry';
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
  AccountDetail: {
    accountId: string;
    registryAddress: string;
  };
};

type ManageAccountsScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'ManageAccounts'
>;

interface RouteParams {
  registryAddress?: string;
  studioName?: string;
  gameName?: string;
}

interface RegistryInfo {
  address: string;
  name: string;
  studioName: string;
  description: string;
  studioId: string;
}

export default function ManageAccountsScreen() {
  const route = useRoute();
  const navigation = useNavigation<ManageAccountsScreenNavigationProp>();

  const params = route.params as RouteParams | undefined;
  const registryAddress = params?.registryAddress || '';
  const studioName = params?.studioName;
  const gameName = params?.gameName;

  const { getGameRegistriesByOwner } = useGameFactory();

  // Registry Management State
  const [availableRegistries, setAvailableRegistries] = useState<RegistryInfo[]>([]);
  const [selectedRegistry, setSelectedRegistry] = useState<RegistryInfo | null>(null);
  const [showRegistryModal, setShowRegistryModal] = useState(!registryAddress);
  const [loadingRegistries, setLoadingRegistries] = useState(false);
  const [refreshingRegistries, setRefreshingRegistries] = useState(false);

  // ✅ SỬA: Luôn gọi useRegistry với địa chỉ cố định ban đầu
  const initialRegistryAddress = registryAddress || ethers.ZeroAddress;
  const {
    loading: accountsLoading,
    error,
    createAccount,
    updateAccountStatus,
    activateAccount,
    deactivateAccount,
    getAccount,
    getAllAccounts,
    clearError,
  } = useRegistry(initialRegistryAddress);

  // Accounts Management State
  const [accounts, setAccounts] = useState<string[]>([]);
  const [accountDetails, setAccountDetails] = useState<{ [key: string]: AccountInfo }>({});
  const [refreshingAccounts, setRefreshingAccounts] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form State
  const [newAccount, setNewAccount] = useState({
    gameId: '',
    accountId: '',
    status: 'ACTIVE',
    tier: 'BRONZE',
    trustScore: 50
  });

  // ✅ SỬA: Tách hàm load accounts và xử lý registry address riêng
  const getCurrentRegistryAddress = useCallback(() => {
    return selectedRegistry?.address || registryAddress || ethers.ZeroAddress;
  }, [selectedRegistry, registryAddress]);

  const loadAccounts = useCallback(async () => {
    const currentRegistryAddress = getCurrentRegistryAddress();

    if (!currentRegistryAddress || !ethers.isAddress(currentRegistryAddress)) {
      return;
    }

    try {
      setRefreshingAccounts(true);
      
      // ✅ SỬA: Kiểm tra nếu registry address thay đổi so với hook
      if (currentRegistryAddress !== initialRegistryAddress) {
        console.log('⚠️ Registry address changed, need to reload component');
        return;
      }

      const accountIds = await getAllAccounts();
      console.log(`📊 All accounts:`, accountIds);
      setAccounts(accountIds);

      // Load chi tiết cho từng account
      const detailPromises = accountIds.map(async accountId => {
        try {
          const details = await getAccount(accountId);
          return { accountId, details };
        } catch (err: any) {
          console.error(`Error loading details for ${accountId}:`, err);
          return { accountId, details: null };
        }
      });

      const results = await Promise.all(detailPromises);
      const newAccountDetails: { [key: string]: AccountInfo } = {};
      results.forEach(({ accountId, details }) => {
        if (details) {
          newAccountDetails[accountId] = details;
        }
      });
      setAccountDetails(newAccountDetails);
    } catch (err: any) {
      console.error('❌ Error loading accounts:', err);
      Alert.alert('Lỗi', `Không thể tải danh sách accounts: ${err.message}`);
    } finally {
      setRefreshingAccounts(false);
    }
  }, [getCurrentRegistryAddress, initialRegistryAddress, getAllAccounts, getAccount]);

  // ✅ SỬA: Tối ưu hóa fetchAllRegistries
  const fetchAllRegistries = useCallback(async () => {
    try {
      setLoadingRegistries(true);
      console.log('🔄 Đang lấy danh sách tất cả game registries...');

      const gameRegistries = await getGameRegistriesByOwner();
      console.log('🎮 Tất cả game registries:', gameRegistries);

      const registriesWithInfo: RegistryInfo[] = gameRegistries.map(registry => ({
        address: registry.contractAddr,
        name: registry.name || `Game ${registry.contractAddr.slice(2, 8)}`,
        studioName: registry.studioId || 'Unknown Studio',
        studioId: registry.studioId || '',
        description: registry.description || 'No description',
      }));

      setAvailableRegistries(registriesWithInfo);

      // ✅ SỬA: Chỉ set selected registry nếu chưa có
      if (registryAddress && !selectedRegistry) {
        const foundRegistry = registriesWithInfo.find(r => 
          r.address.toLowerCase() === registryAddress.toLowerCase()
        );
        if (foundRegistry) {
          setSelectedRegistry(foundRegistry);
          setShowRegistryModal(false);
        }
      }
    } catch (error) {
      console.error('❌ Lỗi khi lấy danh sách registries:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách game registries');
    } finally {
      setLoadingRegistries(false);
    }
  }, [registryAddress, selectedRegistry, getGameRegistriesByOwner]);

  // ✅ SỬA: useEffect đơn giản hơn
  useEffect(() => {
    fetchAllRegistries();
  }, [fetchAllRegistries]);

  useEffect(() => {
    if (getCurrentRegistryAddress() !== ethers.ZeroAddress) {
      loadAccounts();
    }
  }, [loadAccounts, getCurrentRegistryAddress]);

  useEffect(() => {
    if (error) {
      Alert.alert('Lỗi', error);
      clearError();
    }
  }, [error, clearError]);

  // ✅ SỬA: Xử lý chọn registry - reload khi registry thay đổi
  const handleSelectRegistry = async (registry: RegistryInfo) => {
    setSelectedRegistry(registry);
    setShowRegistryModal(false);
    
    // ✅ THÊM: Hiển thị thông báo cần reload khi registry thay đổi
    if (registry.address !== initialRegistryAddress) {
      Alert.alert(
        'Thay đổi Registry',
        'Đã chọn registry mới. Vui lòng quay lại và mở lại màn hình để tải dữ liệu.',
        [{ text: 'OK' }]
      );
    }
  };

  const onRefreshRegistries = async () => {
    setRefreshingRegistries(true);
    try {
      await fetchAllRegistries();
    } catch (error) {
      console.error('Refresh registries error:', error);
    } finally {
      setRefreshingRegistries(false);
    }
  };

  const onRefreshAccounts = async () => {
    await loadAccounts();
  };

  // ✅ SỬA: Hàm thêm account với kiểm tra registry address
  const handleAddAccount = async () => {
    if (!newAccount.gameId.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập Game ID');
      return;
    }
    if (!newAccount.accountId.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập Account ID');
      return;
    }

    // ✅ THÊM: Kiểm tra registry address
    if (getCurrentRegistryAddress() !== initialRegistryAddress) {
      Alert.alert('Lỗi', 'Registry address đã thay đổi. Vui lòng reload màn hình.');
      return;
    }

    try {
      await createAccount(
        newAccount.gameId,
        newAccount.accountId,
        newAccount.status,
        newAccount.tier,
        newAccount.trustScore
      );

      Alert.alert('Thành công', 'Account đã được thêm thành công');
      setNewAccount({
        gameId: '',
        accountId: '',
        status: 'ACTIVE',
        tier: 'BRONZE',
        trustScore: 50
      });
      setShowAddForm(false);
      await loadAccounts();
    } catch (err: any) {
      Alert.alert('Lỗi', err.message);
    }
  };

  // ✅ SỬA: Các hàm xử lý account với kiểm tra registry address
  const handleDeactivateAccount = async (accountId: string) => {
    if (getCurrentRegistryAddress() !== initialRegistryAddress) {
      Alert.alert('Lỗi', 'Registry address đã thay đổi. Vui lòng reload màn hình.');
      return;
    }

    Alert.alert(
      'Xác nhận',
      `Bạn có chắc muốn hủy kích hoạt account ${accountId}?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          onPress: async () => {
            try {
              await deactivateAccount(accountId);
              Alert.alert('Thành công', 'Account đã được hủy kích hoạt');
              await loadAccounts();
            } catch (err: any) {
              Alert.alert('Lỗi', err.message);
            }
          },
        },
      ],
    );
  };

  const handleActivateAccount = async (accountId: string) => {
    if (getCurrentRegistryAddress() !== initialRegistryAddress) {
      Alert.alert('Lỗi', 'Registry address đã thay đổi. Vui lòng reload màn hình.');
      return;
    }

    Alert.alert(
      'Xác nhận',
      `Bạn có chắc muốn kích hoạt account ${accountId}?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          onPress: async () => {
            try {
              await activateAccount(accountId);
              Alert.alert('Thành công', 'Account đã được kích hoạt');
              await loadAccounts();
            } catch (err: any) {
              Alert.alert('Lỗi', err.message);
            }
          },
        },
      ],
    );
  };

  const handleUpdateStatus = async (accountId: string, newStatus: string) => {
    if (getCurrentRegistryAddress() !== initialRegistryAddress) {
      Alert.alert('Lỗi', 'Registry address đã thay đổi. Vui lòng reload màn hình.');
      return;
    }

    try {
      await updateAccountStatus(accountId, newStatus);
      Alert.alert('Thành công', 'Status đã được cập nhật');
      await loadAccounts();
    } catch (err: any) {
      Alert.alert('Lỗi', err.message);
    }
  };

  // ✅ THÊM: Hàm reload component khi registry thay đổi
  const handleReloadScreen = () => {
    navigation.replace('ManageAccounts', {
      registryAddress: getCurrentRegistryAddress(),
      studioName: selectedRegistry?.studioName || studioName || 'Unknown Studio',
      gameName: selectedRegistry?.name || gameName || 'Unknown Game',
    });
  };

  // Render functions
  const renderRegistryItem = ({ item }: { item: RegistryInfo }) => (
    <TouchableOpacity
      style={[
        styles.registryItem,
        selectedRegistry?.address === item.address && styles.registryItemSelected,
      ]}
      onPress={() => handleSelectRegistry(item)}
    >
      <View style={styles.registryHeader}>
        <Text style={styles.registryName}>{item.name}</Text>
        <Text style={styles.registryStudio}>{item.studioName}</Text>
      </View>
      <Text style={styles.registryDescription} numberOfLines={2}>
        {item.description}
      </Text>
      <Text style={styles.registryAddress}>
        {item.address.slice(0, 10)}...{item.address.slice(-8)}
      </Text>
    </TouchableOpacity>
  );

  const renderAccountItem = ({ item: accountId }: { item: string }) => {
    const details = accountDetails[accountId];

    return (
      <View style={styles.accountCard}>
        <View style={styles.accountHeader}>
          <Text style={styles.accountId}>{accountId}</Text>
          <View style={[
            styles.statusBadge,
            details?.isActive ? styles.activeBadge : styles.inactiveBadge,
          ]}>
            <Text style={styles.statusText}>
              {details?.isActive ? 'ACTIVE' : 'INACTIVE'}
            </Text>
          </View>
        </View>

        {details && (
          <>
            <View style={styles.accountInfo}>
              <Text style={styles.infoLabel}>Game ID:</Text>
              <Text style={styles.infoValue}>{details.gameId}</Text>
            </View>
            
            <View style={styles.accountStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Status</Text>
                <Text style={styles.statValue}>{details.status}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Tier</Text>
                <Text style={styles.statValue}>{details.tier}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Trust Score</Text>
                <Text style={styles.statValue}>{details.trustScore}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Level</Text>
                <Text style={styles.statValue}>{details.level}</Text>
              </View>
            </View>

            <View style={styles.accountInfo}>
              <Text style={styles.infoLabel}>Cập nhật lần cuối:</Text>
              <Text style={styles.infoValue}>
                {new Date(details.updatedAt * 1000).toLocaleDateString('vi-VN')}
              </Text>
            </View>
          </>
        )}

        <View style={styles.accountActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() =>
              navigation.navigate('AccountDetail', {
                accountId,
                registryAddress: selectedRegistry?.address || registryAddress,
              })
            }
          >
            <Text style={styles.actionText}>Chi tiết</Text>
          </TouchableOpacity>

          {details?.isActive ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.deactivateButton]}
              onPress={() => handleDeactivateAccount(accountId)}
            >
              <Text style={[styles.actionText, styles.deactivateText]}>
                Hủy kích hoạt
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionButton, styles.activateButton]}
              onPress={() => handleActivateAccount(accountId)}
            >
              <Text style={[styles.actionText, styles.activateText]}>
                Kích hoạt
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Quick Actions */}
        {details?.isActive && (
          <View style={styles.quickActions}>
            <Text style={styles.quickActionsTitle}>Thay đổi nhanh:</Text>
            <View style={styles.quickActionsRow}>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => handleUpdateStatus(accountId, 'VERIFIED')}
              >
                <Text style={styles.quickActionText}>Verified</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => handleUpdateStatus(accountId, 'BANNED')}
              >
                <Text style={styles.quickActionText}>Banned</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => handleUpdateStatus(accountId, 'SUSPENDED')}
              >
                <Text style={styles.quickActionText}>Suspended</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  };

  // ✅ THÊM: Hiển thị cảnh báo khi registry address không khớp
  const shouldShowReloadWarning = getCurrentRegistryAddress() !== initialRegistryAddress;

  // ✅ SỬA: Modal chọn registry - sử dụng ScrollView
  if (showRegistryModal) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Chọn Game Registry</Text>
          <Text style={styles.subtitle}>
            Chọn một game registry để quản lý accounts
          </Text>
        </View>

        <FlatList
          data={availableRegistries}
          renderItem={renderRegistryItem}
          keyExtractor={item => item.address}
          refreshControl={
            <RefreshControl
              refreshing={refreshingRegistries}
              onRefresh={onRefreshRegistries}
              colors={['#6366F1']}
            />
          }
          contentContainerStyle={styles.registryListContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                Chưa có game registry nào
              </Text>
              <Text style={styles.emptyStateSubtext}>
                Vui lòng tạo game registry trước
              </Text>
              <TouchableOpacity
                style={styles.createButton}
                onPress={() => navigation.navigate('GameRegistry')}
              >
                <Text style={styles.createButtonText}>Tạo Game Registry</Text>
              </TouchableOpacity>
            </View>
          }
        />
      </View>
    );
  }

  if (loadingRegistries) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  const currentRegistry = selectedRegistry || (registryAddress ? {
    address: registryAddress,
    name: gameName || 'Unknown Game',
    studioName: studioName || 'Unknown Studio',
    description: '',
    studioId: '',
  } : null);

  // ✅ SỬA: Sử dụng ScrollView bao bọc toàn bộ màn hình
  return (
    <ScrollView 
      style={styles.scrollContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.title}>Quản lý Accounts</Text>
            <View style={styles.headerActions}>
              {shouldShowReloadWarning && (
                <TouchableOpacity
                  style={styles.reloadButton}
                  onPress={handleReloadScreen}
                >
                  <Text style={styles.reloadButtonText}>Reload</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.changeButton}
                onPress={() => setShowRegistryModal(true)}
              >
                <Text style={styles.changeButtonText}>Đổi Registry</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Cảnh báo reload */}
          {shouldShowReloadWarning && (
            <View style={styles.warningBanner}>
              <Text style={styles.warningText}>
                Đã chọn registry mới. Nhấn Reload để tải dữ liệu.
              </Text>
            </View>
          )}

          {currentRegistry && (
            <>
              <Text style={styles.registryTitle}>{currentRegistry.name}</Text>
              <Text style={styles.registryStudio}>{currentRegistry.studioName}</Text>
              <Text style={styles.registryAddress}>
                {currentRegistry.address.slice(0, 10)}...
                {currentRegistry.address.slice(-8)}
              </Text>
              
              <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{accounts.length}</Text>
                  <Text style={styles.statLabel}>Tổng Accounts</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>
                    {Object.values(accountDetails).filter(acc => acc.isActive).length}
                  </Text>
                  <Text style={styles.statLabel}>Active</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>
                    {Object.values(accountDetails).filter(acc => !acc.isActive).length}
                  </Text>
                  <Text style={styles.statLabel}>Inactive</Text>
                </View>
              </View>
            </>
          )}
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddForm(!showAddForm)}
        >
          <Text style={styles.addButtonText}>
            {showAddForm ? 'Hủy' : '+ Thêm Account'}
          </Text>
        </TouchableOpacity>

        {showAddForm && (
          <View style={styles.addForm}>
            <Text style={styles.formTitle}>Thêm Account Mới</Text>

            <TextInput
              style={styles.input}
              placeholder="Game ID *"
              value={newAccount.gameId}
              onChangeText={text => setNewAccount(prev => ({ ...prev, gameId: text }))}
            />

            <TextInput
              style={styles.input}
              placeholder="Account ID *"
              value={newAccount.accountId}
              onChangeText={text => setNewAccount(prev => ({ ...prev, accountId: text }))}
            />

            <View style={styles.formRow}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Status</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.statusOptions}>
                    {['ACTIVE', 'PENDING', 'VERIFIED', 'SUSPENDED'].map(status => (
                      <TouchableOpacity
                        key={status}
                        style={[
                          styles.statusOption,
                          newAccount.status === status && styles.statusOptionSelected,
                        ]}
                        onPress={() => setNewAccount(prev => ({ ...prev, status }))}
                      >
                        <Text style={[
                          styles.statusOptionText,
                          newAccount.status === status && styles.statusOptionTextSelected,
                        ]}>
                          {status}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>

            <View style={styles.formRow}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Tier</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.tierOptions}>
                    {['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'].map(tier => (
                      <TouchableOpacity
                        key={tier}
                        style={[
                          styles.tierOption,
                          newAccount.tier === tier && styles.tierOptionSelected,
                        ]}
                        onPress={() => setNewAccount(prev => ({ ...prev, tier }))}
                      >
                        <Text style={[
                          styles.tierOptionText,
                          newAccount.tier === tier && styles.tierOptionTextSelected,
                        ]}>
                          {tier}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>

            <View style={styles.formRow}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Trust Score: {newAccount.trustScore}</Text>
                <View style={styles.sliderContainer}>
                  <Text style={styles.sliderMin}>0</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.trustScoreOptions}>
                      {[0, 25, 50, 75, 100].map(score => (
                        <TouchableOpacity
                          key={score}
                          style={[
                            styles.trustScoreOption,
                            newAccount.trustScore === score && styles.trustScoreOptionSelected,
                          ]}
                          onPress={() => setNewAccount(prev => ({ ...prev, trustScore: score }))}
                        >
                          <Text style={[
                            styles.trustScoreText,
                            newAccount.trustScore === score && styles.trustScoreTextSelected,
                          ]}>
                            {score}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                  <Text style={styles.sliderMax}>100</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.submitButton,
                accountsLoading && styles.submitButtonDisabled,
              ]}
              onPress={handleAddAccount}
              disabled={accountsLoading}
            >
              {accountsLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>Thêm Account</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* ✅ SỬA: Hiển thị danh sách accounts trong cùng ScrollView */}
        <View style={styles.accountsSection}>
          <Text style={styles.accountsTitle}>Danh sách Accounts ({accounts.length})</Text>
          
          {accounts.length > 0 ? (
            accounts.map(accountId => (
              <View key={accountId}>
                {renderAccountItem({ item: accountId })}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Chưa có account nào</Text>
              <Text style={styles.emptyStateSubtext}>
                Thêm account đầu tiên để bắt đầu
              </Text>
            </View>
          )}
        </View>

        {/* Refresh Control cho toàn bộ màn hình */}
        <RefreshControl
          refreshing={refreshingAccounts}
          onRefresh={onRefreshAccounts}
          colors={['#6366F1']}
          style={styles.globalRefreshControl}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // ✅ SỬA: Thêm styles cho scroll
  scrollContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  // ... giữ nguyên các styles khác

  header: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  reloadButton: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  reloadButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 12,
  },
  changeButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  changeButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 12,
  },
  warningBanner: {
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
    marginBottom: 12,
  },
  warningText: {
    color: '#92400e',
    fontSize: 14,
  },
  registryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  registryStudio: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  registryAddress: {
    fontSize: 12,
    color: '#9ca3af',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  statCard: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#6366f1',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#10b981',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  addForm: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: '#f9fafb',
  },
  formRow: {
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  statusOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  statusOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#f9fafb',
  },
  statusOptionSelected: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  statusOptionText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  statusOptionTextSelected: {
    color: '#ffffff',
  },
  tierOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  tierOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#f9fafb',
  },
  tierOptionSelected: {
    backgroundColor: '#f59e0b',
    borderColor: '#f59e0b',
  },
  tierOptionText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  tierOptionTextSelected: {
    color: '#ffffff',
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sliderMin: {
    fontSize: 12,
    color: '#6b7280',
    width: 20,
  },
  sliderMax: {
    fontSize: 12,
    color: '#6b7280',
    width: 30,
  },
  trustScoreOptions: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
  },
  trustScoreOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#f9fafb',
    minWidth: 40,
    alignItems: 'center',
  },
  trustScoreOptionSelected: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  trustScoreText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  trustScoreTextSelected: {
    color: '#ffffff',
  },
  submitButton: {
    backgroundColor: '#6366f1',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  // ✅ THÊM: Section cho danh sách accounts
  accountsSection: {
    marginBottom: 16,
  },
  accountsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  accountCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  accountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  accountId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  activeBadge: {
    backgroundColor: '#dcfce7',
  },
  inactiveBadge: {
    backgroundColor: '#fecaca',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  accountInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#1f2937',
    fontWeight: '600',
  },
  accountStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f3f4f6',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  accountActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  actionButton: {
    flex: 1,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
  },
  deactivateButton: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  deactivateText: {
    color: '#dc2626',
  },
  activateButton: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  activateText: {
    color: '#16a34a',
  },
  quickActions: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: '#f3f4f6',
  },
  quickActionsTitle: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 6,
    fontWeight: '500',
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  quickActionButton: {
    flex: 1,
    padding: 6,
    borderRadius: 4,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  quickActionText: {
    fontSize: 10,
    color: '#4b5563',
    fontWeight: '500',
  },
  // Styles cho registry modal
  registryListContent: {
    padding: 16,
  },
  registryItem: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  registryItemSelected: {
    borderColor: '#6366f1',
    borderWidth: 2,
  },
  registryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  registryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  
  registryDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
 
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 16,
  },
  createButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  createButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  globalRefreshControl: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
});
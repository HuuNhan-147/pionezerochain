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
import { useRoute } from '@react-navigation/native';
import useRegistry from '../hooks/useGameRegistry';
import { useAccountHistory, AccountUpdate } from '../hooks/useGameHistory';

interface RouteParams {
  accountId: string;
  registryAddress: string;
}
type UpdateField = 'status' | 'tier' | 'trustScore' | 'level';
export default function AccountDetailScreen() {
  const route = useRoute();
  const { accountId, registryAddress } = route.params as RouteParams;

  const {
    loading,
    error,
    getAccount,
    updateAccountStatus,
    updateAccountTier,
    updateAccountTrustScore,
    updateAccountLevel,
    activateAccount,
    deactivateAccount,
    clearError,
  } = useRegistry(registryAddress);

  const {
    loading: historyLoading,
    getAccountHistory,
    getStatusHistory,
    getTierHistory,
    getTrustScoreHistory,
    grantSelfRegistry,
    recordAccountUpdate,
  } = useAccountHistory();

  const [accountInfo, setAccountInfo] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<AccountUpdate[]>([]);
  const [historyType, setHistoryType] = useState<
    'all' | 'status' | 'tier' | 'trustScore'
  >('all');
  const [grantingRole, setGrantingRole] = useState(false); // ✅ THÊM trạng thái cấp quyền

  // Form data đơn giản - ✅ SỬA: Theo hook mới
  const [updateData, setUpdateData] = useState({
    field: 'status' as 'status' | 'tier' | 'trustScore' | 'level',
    newValue: '',
    notes: '',
  });
  const loadHistory = useCallback(async () => {
    try {
      let historyData: AccountUpdate[] = [];

      switch (historyType) {
        case 'status':
          historyData = await getStatusHistory(accountId);
          break;
        case 'tier':
          historyData = await getTierHistory(accountId);
          break;
        case 'trustScore':
          historyData = await getTrustScoreHistory(accountId);
          break;
        default:
          historyData = await getAccountHistory(accountId);
      }

      setHistory(historyData);
    } catch (err: any) {
      console.warn('Không thể tải lịch sử:', err.message);
    }
  }, [
    accountId,
    historyType,
    getAccountHistory,
    getStatusHistory,
    getTierHistory,
    getTrustScoreHistory,
  ]);
  // Load account data
  const loadAccountData = useCallback(async () => {
    try {
      const info = await getAccount(accountId);
      setAccountInfo(info);

      // Load history nếu đang hiển thị
      if (showHistory) {
        await loadHistory();
      }
    } catch (err: any) {
      Alert.alert('Lỗi', `Không thể tải thông tin: ${err.message}`);
    }
  }, [accountId, getAccount, showHistory, loadHistory]); // ✅ THÊM loadHistory

  // Load history

  // Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAccountData();
    setRefreshing(false);
  }, [loadAccountData]);

  // Xử lý lỗi
  useEffect(() => {
    if (error) {
      Alert.alert('Lỗi', error);
      clearError();
    }
  }, [error, clearError]);

  // Load data khi mount
  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  // Load history khi type thay đổi
  useEffect(() => {
    if (showHistory) {
      loadHistory();
    }
  }, [showHistory, historyType, loadHistory]);
  const ensureRegistryRole = async (): Promise<boolean> => {
    try {
      setGrantingRole(true);
      await grantSelfRegistry();
      console.log('✅ Đã có REGISTRY_ROLE');
      return true;
    } catch (err: any) {
      console.warn('❌ Không thể cấp quyền:', err.message);

      if (err.message.includes('ADMIN')) {
        Alert.alert(
          'Thiếu quyền ADMIN',
          'Bạn cần quyền ADMIN để cấp REGISTRY_ROLE. Vui lòng liên hệ quản trị viên.',
          [{ text: 'OK' }],
        );
      } else {
        Alert.alert('Lỗi cấp quyền', err.message);
      }
      return false;
    } finally {
      setGrantingRole(false);
    }
  };
  // ✅ SỬA: Cập nhật account theo hook mới
  const handleUpdateAccount = async () => {
    if (!updateData.newValue.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập giá trị mới');
      return;
    }

    try {
      // ✅ ĐẢM BẢO CÓ QUYỀN TRƯỚC KHI THỰC HIỆN
      const hasRole = await ensureRegistryRole();
      if (!hasRole) {
        return; // Dừng nếu không có quyền
      }

      const oldValue = getCurrentValue(updateData.field);

      let updatePromise: Promise<void>;

      switch (updateData.field) {
        case 'status':
          updatePromise = updateAccountStatus(accountId, updateData.newValue);
          break;
        case 'tier':
          updatePromise = updateAccountTier(accountId, updateData.newValue);
          break;
        case 'trustScore':
          updatePromise = updateAccountTrustScore(
            accountId,
            parseInt(updateData.newValue, 10),
          );
          break;
        case 'level':
          updatePromise = updateAccountLevel(
            accountId,
            parseInt(updateData.newValue, 10),
          );
          break;
        default:
          throw new Error('Loại cập nhật không hợp lệ');
      }

      await updatePromise;

      // ✅ GHI LỊCH SỬ (sau khi đã có quyền)
      try {
        await recordAccountUpdate(
          accountId,
          `${updateData.field.toUpperCase()}_UPDATE`,
          oldValue,
          updateData.newValue,
          'user',
          updateData.notes || `Updated ${updateData.field}`,
        );
      } catch (historyErr) {
        console.warn('Không thể ghi lịch sử:', historyErr);
      }

      Alert.alert('Thành công', 'Đã cập nhật thành công');

      // Reset và reload
      setUpdateData({ field: 'status', newValue: '', notes: '' });
      setShowUpdateForm(false);
      await loadAccountData();
    } catch (err: any) {
      Alert.alert('Lỗi', err.message);
    }
  };
  // ✅ SỬA: Hủy kích hoạt account theo hook mới
  const handleDeactivate = async () => {
    Alert.alert('Xác nhận', 'Hủy kích hoạt account này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xác nhận',
        onPress: async () => {
          try {
            await deactivateAccount(accountId); // ✅ SỬA: Không cần gameId

            // Ghi lịch sử
            try {
              await recordAccountUpdate(
                accountId,
                'STATUS_UPDATE',
                'active',
                'inactive',
                'user',
                'Account deactivated',
              );
            } catch (historyErr) {
              console.warn('Không thể ghi lịch sử:', historyErr);
            }

            Alert.alert('Thành công', 'Đã hủy kích hoạt');
            await loadAccountData();
          } catch (err: any) {
            Alert.alert('Lỗi', err.message);
          }
        },
      },
    ]);
  };

  // ✅ SỬA: Kích hoạt account theo hook mới
  const handleActivate = async () => {
    Alert.alert('Xác nhận', 'Kích hoạt account này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xác nhận',
        onPress: async () => {
          try {
            await activateAccount(accountId); // ✅ SỬA: Hàm mới từ hook

            // Ghi lịch sử
            try {
              await recordAccountUpdate(
                accountId,
                'STATUS_UPDATE',
                'inactive',
                'active',
                'user',
                'Account activated',
              );
            } catch (historyErr) {
              console.warn('Không thể ghi lịch sử:', historyErr);
            }

            Alert.alert('Thành công', 'Đã kích hoạt');
            await loadAccountData();
          } catch (err: any) {
            Alert.alert('Lỗi', err.message);
          }
        },
      },
    ]);
  };

  // Lấy giá trị hiện tại
  const getCurrentValue = (field: string) => {
    if (!accountInfo) return '';

    switch (field) {
      case 'status':
        return accountInfo.status || 'active';
      case 'tier':
        return accountInfo.tier || 'BRONZE';
      case 'trustScore':
        return accountInfo.trustScore?.toString() || '50';
      case 'level':
        return accountInfo.level?.toString() || '1';
      default:
        return '';
    }
  };

  // Format timestamp
  const formatTime = (timestamp: number) => {
    if (!timestamp) return 'N/A';
    return new Date(timestamp * 1000).toLocaleString('vi-VN');
  };

  // Quick status update
  const handleQuickStatusUpdate = async (newStatus: string) => {
    try {
      const oldStatus = accountInfo?.status || 'active';
      await updateAccountStatus(accountId, newStatus);

      try {
        await recordAccountUpdate(
          accountId,
          'STATUS_UPDATE',
          oldStatus,
          newStatus,
          'user',
          'Quick status update',
        );
      } catch (historyErr) {
        console.warn('Không thể ghi lịch sử:', historyErr);
      }

      Alert.alert('Thành công', `Đã cập nhật status thành: ${newStatus}`);
      await loadAccountData();
    } catch (err: any) {
      Alert.alert('Lỗi', err.message);
    }
  };

  if (loading && !accountInfo) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text>Đang tải...</Text>
      </View>
    );
  }

  if (!accountInfo) {
    return (
      <View style={styles.center}>
        <Text>Không tìm thấy account</Text>
        <TouchableOpacity style={styles.button} onPress={loadAccountData}>
          <Text style={styles.buttonText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    );
  }
  const renderRoleManagement = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Quản lý quyền</Text>
      <View style={styles.card}>
        <Text style={styles.roleInfoText}>
          Cần REGISTRY_ROLE để ghi lịch sử
        </Text>
        <TouchableOpacity
          style={[styles.roleButton, grantingRole && styles.roleButtonDisabled]}
          onPress={ensureRegistryRole}
          disabled={grantingRole}
        >
          {grantingRole ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text style={styles.roleButtonText}>🔑 Tự cấp REGISTRY_ROLE</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Thông tin account */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thông tin Account</Text>
        <View style={styles.card}>
          <InfoRow label="Account ID" value={accountInfo.accountId} />
          <InfoRow label="Game ID" value={accountInfo.gameId} />
          <InfoRow label="Trạng thái" value={accountInfo.status} />
          <InfoRow label="Tier" value={accountInfo.tier} />
          <InfoRow
            label="Trust Score"
            value={accountInfo.trustScore?.toString()}
          />
          <InfoRow label="Level" value={accountInfo.level?.toString()} />
          <InfoRow label="Active" value={accountInfo.isActive ? 'Yes' : 'No'} />
          <InfoRow
            label="Cập nhật lần cuối"
            value={formatTime(accountInfo.updatedAt)}
          />
        </View>
      </View>
      {renderRoleManagement()}
      {/* Quick Actions */}
      {accountInfo.isActive && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thay đổi nhanh</Text>
          <View style={styles.card}>
            <Text style={styles.quickActionTitle}>Status:</Text>
            <View style={styles.quickActionsRow}>
              {['ACTIVE', 'VERIFIED', 'SUSPENDED', 'BANNED'].map(status => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.quickActionButton,
                    accountInfo.status === status &&
                      styles.quickActionButtonActive,
                  ]}
                  onPress={() => handleQuickStatusUpdate(status)}
                >
                  <Text
                    style={[
                      styles.quickActionText,
                      accountInfo.status === status &&
                        styles.quickActionTextActive,
                    ]}
                  >
                    {status}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Hành động</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowUpdateForm(!showUpdateForm)}
          >
            <Text style={styles.actionButtonText}>
              {showUpdateForm ? '❌ Hủy' : '✏️ Cập nhật'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={async () => {
              if (!showHistory) {
                await loadHistory();
              }
              setShowHistory(!showHistory);
            }}
          >
            <Text style={styles.actionButtonText}>
              {showHistory ? '❌ Đóng' : '📊 Lịch sử'}
            </Text>
          </TouchableOpacity>

          {accountInfo.isActive ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.dangerButton]}
              onPress={handleDeactivate}
            >
              <Text style={styles.actionButtonText}>🚫 Hủy kích hoạt</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionButton, styles.successButton]}
              onPress={handleActivate}
            >
              <Text style={styles.actionButtonText}>✅ Kích hoạt</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Form cập nhật */}
        {showUpdateForm && accountInfo.isActive && (
          <View style={styles.card}>
            <Text style={styles.formTitle}>Cập nhật thông tin</Text>

            <Text style={styles.formLabel}>Loại cập nhật</Text>
            <View style={styles.fieldsRow}>
              {(['status', 'tier', 'trustScore', 'level'] as UpdateField[]).map(
                field => (
                  <TouchableOpacity
                    key={field}
                    style={[
                      styles.fieldChip,
                      updateData.field === field && styles.fieldChipActive,
                    ]}
                    onPress={() => setUpdateData(prev => ({ ...prev, field }))}
                  >
                    <Text
                      style={
                        updateData.field === field
                          ? styles.fieldChipTextActive
                          : styles.fieldChipText
                      }
                    >
                      {field}
                    </Text>
                  </TouchableOpacity>
                ),
              )}
            </View>

            <Text style={styles.currentValue}>
              Giá trị hiện tại:{' '}
              <Text style={styles.currentValueHighlight}>
                {getCurrentValue(updateData.field)}
              </Text>
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Giá trị mới..."
              value={updateData.newValue}
              onChangeText={text =>
                setUpdateData(prev => ({ ...prev, newValue: text }))
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Ghi chú (tùy chọn)"
              value={updateData.notes}
              onChangeText={text =>
                setUpdateData(prev => ({ ...prev, notes: text }))
              }
            />

            <TouchableOpacity
              style={[
                styles.button,
                (!updateData.newValue || loading) && styles.buttonDisabled,
              ]}
              onPress={handleUpdateAccount}
              disabled={!updateData.newValue || loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.buttonText}>Cập nhật</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Lịch sử */}
      {showHistory && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lịch sử thay đổi</Text>

          {/* History Type Filter */}
          <View style={styles.historyFilter}>
            {(['all', 'status', 'tier', 'trustScore'] as const).map(type => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.historyFilterButton,
                  historyType === type && styles.historyFilterButtonActive,
                ]}
                onPress={() => setHistoryType(type)}
              >
                <Text
                  style={[
                    styles.historyFilterText,
                    historyType === type && styles.historyFilterTextActive,
                  ]}
                >
                  {type === 'all'
                    ? 'Tất cả'
                    : type === 'status'
                    ? 'Status'
                    : type === 'tier'
                    ? 'Tier'
                    : 'Trust Score'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {historyLoading ? (
            <ActivityIndicator size="small" style={styles.historyLoading} />
          ) : history.length === 0 ? (
            <Text style={styles.emptyText}>Chưa có lịch sử</Text>
          ) : (
            history.map((item, index) => (
              <View key={index} style={styles.historyItem}>
                <View style={styles.historyHeader}>
                  <Text style={styles.historyType}>{item.updateType}</Text>
                  <Text style={styles.historyTime}>
                    {formatTime(item.timestamp)}
                  </Text>
                </View>
                <View style={styles.historyValues}>
                  <Text style={styles.historyOld}>Từ: {item.oldValue}</Text>
                  <Text style={styles.historyArrow}>→</Text>
                  <Text style={styles.historyNew}>Thành: {item.newValue}</Text>
                </View>
                {item.notes && (
                  <Text style={styles.historyNotes}>Ghi chú: {item.notes}</Text>
                )}
                <Text style={styles.historyBy}>Bởi: {item.updatedBy}</Text>
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

// Component hiển thị thông tin
const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}:</Text>
    <Text style={styles.infoValue}>{value || 'N/A'}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1e293b',
  },
  card: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoLabel: {
    fontWeight: '600',
    color: '#64748b',
    fontSize: 14,
  },
  infoValue: {
    color: '#1e293b',
    fontSize: 14,
    fontWeight: '500',
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  quickActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickActionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  quickActionButtonActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  quickActionTextActive: {
    color: '#ffffff',
  },
  actionButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    flex: 1,
    minWidth: 100,
    alignItems: 'center',
  },
  dangerButton: {
    backgroundColor: '#ef4444',
  },
  successButton: {
    backgroundColor: '#10b981',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  formTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1e293b',
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  fieldsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  fieldChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  fieldChipActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  fieldChipText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  fieldChipTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  currentValue: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
  },
  currentValueHighlight: {
    color: '#1e293b',
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: 'white',
    fontSize: 14,
  },
  button: {
    backgroundColor: '#6366F1',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#9ca3af',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  historyFilter: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 8,
  },
  historyFilterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
  },
  historyFilterButtonActive: {
    backgroundColor: '#6366F1',
  },
  historyFilterText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  historyFilterTextActive: {
    color: 'white',
  },
  historyLoading: {
    marginVertical: 20,
  },
  historyItem: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#6366F1',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  historyType: {
    fontWeight: '600',
    color: '#6366F1',
    fontSize: 14,
  },
  historyTime: {
    color: '#64748b',
    fontSize: 12,
  },
  historyValues: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  historyOld: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '500',
  },
  historyArrow: {
    fontSize: 12,
    color: '#64748b',
  },
  historyNew: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '500',
  },
  historyNotes: {
    fontSize: 12,
    color: '#64748b',
    fontStyle: 'italic',
    marginBottom: 4,
  },
  historyBy: {
    fontSize: 11,
    color: '#94a3b8',
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    fontStyle: 'italic',
    padding: 20,
  },
  roleButton: {
    backgroundColor: '#FFA000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },

  roleButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },

  roleButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },

  roleInfoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
});

import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  TextInput,
  RefreshControl 
} from 'react-native';
import useWallet from '../hooks/useWalletConnect';
import { useGameFactory } from '../hooks/useGameFactory';

interface RoleInfo {
  role: string;
  description: string;
  permissions: string[];
  color: string;
}

interface UserRole {
  address: string;
  roles: string[];
  gameRegistry?: string;
}

const RoleManagementScreen: React.FC = () => {
  const { address, connected, provider } = useWallet();
  const { getGameRegistriesByOwner } = useGameFactory();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedRegistry, setSelectedRegistry] = useState<string>('');
  const [gameRegistries, setGameRegistries] = useState<any[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [newAddress, setNewAddress] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('');

  // Định nghĩa các role trong hệ thống
  const roles: RoleInfo[] = [
    {
      role: 'DEFAULT_ADMIN_ROLE',
      description: 'Quyền quản trị cao nhất',
      permissions: ['Thêm/xóa account manager', 'Thêm/xóa auditor', 'Cập nhật chủ sở hữu'],
      color: '#EF4444'
    },
    {
      role: 'ACCOUNT_MANAGER_ROLE',
      description: 'Quản lý tài khoản game',
      permissions: ['Thêm account mới', 'Deactivate account', 'Cập nhật trạng thái', 'Cập nhật processes'],
      color: '#10B981'
    },
    {
      role: 'AUDITOR_ROLE',
      description: 'Kiểm toán viên',
      permissions: ['Xem tất cả accounts', 'Theo dõi lịch sử thay đổi', 'Xác minh tính minh bạch'],
      color: '#3B82F6'
    }
  ];

  // ✅ Sửa lỗi: Dùng useCallback cho fetchGameRegistries
  const fetchGameRegistries = useCallback(async () => {
    if (!connected || !address) return;
    
    try {
      const registries = await getGameRegistriesByOwner();
      setGameRegistries(registries);
      if (registries.length > 0 && !selectedRegistry) {
        setSelectedRegistry(registries[0].contractAddr);
      }
    } catch (error) {
      console.error('Error fetching game registries:', error);
    }
  }, [connected, address, getGameRegistriesByOwner, selectedRegistry]);

  // ✅ Sửa lỗi: Dùng useCallback cho loadUserRoles
  const loadUserRoles = useCallback(async () => {
    if (!selectedRegistry || !provider) return;

    try {
      // TODO: Implement logic to fetch current roles from blockchain
      // This is a mock implementation
      const mockUserRoles: UserRole[] = [
        {
          address: address!,
          roles: ['DEFAULT_ADMIN_ROLE', 'ACCOUNT_MANAGER_ROLE'],
          gameRegistry: selectedRegistry
        }
      ];
      setUserRoles(mockUserRoles);
    } catch (error) {
      console.error('Error loading user roles:', error);
    }
  }, [selectedRegistry, provider, address]);

  // ✅ Sửa lỗi: Dùng useCallback cho onRefresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchGameRegistries(), loadUserRoles()]);
    setRefreshing(false);
  }, [fetchGameRegistries, loadUserRoles]);

  // ✅ Sửa lỗi: Thêm fetchGameRegistries vào dependencies
  useEffect(() => {
    if (connected) {
      fetchGameRegistries();
    }
  }, [connected, address, fetchGameRegistries]);

  // ✅ Sửa lỗi: Thêm loadUserRoles vào dependencies
  useEffect(() => {
    if (selectedRegistry) {
      loadUserRoles();
    }
  }, [selectedRegistry, loadUserRoles]);

  const handleAddRole = async () => {
    if (!newAddress || !selectedRole || !selectedRegistry) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin');
      return;
    }

    try {
      // TODO: Implement blockchain call to add role
      // const contract = new ethers.Contract(selectedRegistry, GameRegistryABI, provider.getSigner());
      
      Alert.alert('Thành công', `Đã thêm role ${selectedRole} cho ${newAddress}`);
      setNewAddress('');
      setSelectedRole('');
      loadUserRoles();
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể thêm role');
      console.error('Error adding role:', error);
    }
  };

  const handleRemoveRole = async (userAddress: string, role: string) => {
    try {
      // TODO: Implement blockchain call to remove role
      Alert.alert('Thành công', `Đã xóa role ${role} của ${userAddress}`);
      loadUserRoles();
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể xóa role');
      console.error('Error removing role:', error);
    }
  };
  const RoleBadge: React.FC<{ role: string }> = ({ role }) => {
    const roleInfo = roles.find(r => r.role === role);
    return (
      <View style={[styles.roleBadge, { backgroundColor: roleInfo?.color || '#6B7280' }]}>
        <Text style={styles.roleBadgeText}>
          {role.replace('_ROLE', '').replace(/_/g, ' ')}
        </Text>
      </View>
    );
  };

  if (!connected) {
    return (
      <View style={styles.container}>
        <View style={styles.disconnectedState}>
          <Text style={styles.disconnectedTitle}>Chưa kết nối ví</Text>
          <Text style={styles.disconnectedText}>
            Vui lòng kết nối ví để quản lý quyền
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Quản lý Quyền</Text>
        <Text style={styles.subtitle}>
          Phân quyền quản lý cho hệ thống truy xuất nguồn gốc
        </Text>
      </View>

      {/* Game Registry Selector */}
      {gameRegistries.length > 0 && (
        <View style={styles.registrySection}>
          <Text style={styles.sectionTitle}>Chọn Game Registry</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.registryList}>
            {gameRegistries.map((registry) => (
              <TouchableOpacity
                key={registry.contractAddr}
                style={[
                  styles.registryItem,
                  selectedRegistry === registry.contractAddr && styles.registryItemSelected
                ]}
                onPress={() => setSelectedRegistry(registry.contractAddr)}
              >
                <Text style={styles.registryName}>{registry.name}</Text>
                <Text style={styles.registryAddress}>
                  {registry.contractAddr.slice(0, 8)}...{registry.contractAddr.slice(-6)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {!selectedRegistry ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateTitle}>Chưa có Game Registry</Text>
          <Text style={styles.emptyStateText}>
            Tạo Game Registry đầu tiên để bắt đầu phân quyền
          </Text>
        </View>
      ) : (
        <>
          {/* Role Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Các Loại Quyền Trong Hệ Thống</Text>
            {roles.map((roleInfo) => (
              <View key={roleInfo.role} style={styles.roleCard}>
                <View style={[styles.roleHeader, { borderLeftColor: roleInfo.color }]}>
                  <View>
                    <Text style={styles.roleName}>{roleInfo.role.replace('_ROLE', '')}</Text>
                    <Text style={styles.roleDescription}>{roleInfo.description}</Text>
                  </View>
                  <View style={[styles.roleIndicator, { backgroundColor: roleInfo.color }]} />
                </View>
                <View style={styles.permissionsList}>
                  {roleInfo.permissions.map((permission, index) => (
                    <Text key={index} style={styles.permissionItem}>• {permission}</Text>
                  ))}
                </View>
              </View>
            ))}
          </View>

          {/* Add New Role */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Thêm Quyền Mới</Text>
            <View style={styles.addRoleForm}>
              <TextInput
                style={styles.input}
                placeholder="Địa chỉ ví (0x...)"
                value={newAddress}
                onChangeText={setNewAddress}
                placeholderTextColor="#9CA3AF"
              />
              
              <Text style={styles.inputLabel}>Chọn quyền:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.roleSelector}>
                {roles.map((roleInfo) => (
                  <TouchableOpacity
                    key={roleInfo.role}
                    style={[
                      styles.roleOption,
                      selectedRole === roleInfo.role && { backgroundColor: roleInfo.color }
                    ]}
                    onPress={() => setSelectedRole(roleInfo.role)}
                  >
                    <Text style={[
                      styles.roleOptionText,
                      selectedRole === roleInfo.role && styles.roleOptionTextSelected
                    ]}>
                      {roleInfo.role.replace('_ROLE', '').replace(/_/g, ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity 
                style={[
                  styles.addButton,
                  (!newAddress || !selectedRole) && styles.addButtonDisabled
                ]}
                onPress={handleAddRole}
                disabled={!newAddress || !selectedRole}
              >
                <Text style={styles.addButtonText}>Thêm Quyền</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Current Role Assignments */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Phân Quyền Hiện Tại</Text>
            {userRoles.length === 0 ? (
              <View style={styles.emptyRoles}>
                <Text style={styles.emptyRolesText}>Chưa có phân quyền nào</Text>
              </View>
            ) : (
              userRoles.map((user) => (
                <View key={user.address} style={styles.userRoleCard}>
                  <View style={styles.userInfo}>
                    <Text style={styles.userAddress}>
                      {user.address.slice(0, 8)}...{user.address.slice(-6)}
                    </Text>
                    {user.address.toLowerCase() === address?.toLowerCase() && (
                      <Text style={styles.youBadge}>(Bạn)</Text>
                    )}
                  </View>
                  
                  <View style={styles.rolesList}>
                    {user.roles.map((role) => (
                      <View key={role} style={styles.roleItem}>
                        <RoleBadge role={role} />
                        {user.address.toLowerCase() !== address?.toLowerCase() && (
                          <TouchableOpacity 
                            style={styles.removeButton}
                            onPress={() => handleRemoveRole(user.address, role)}
                          >
                            <Text style={styles.removeButtonText}>×</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Quick Actions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Thao Tác Nhanh</Text>
            <View style={styles.quickActions}>
              <TouchableOpacity style={styles.quickActionButton}>
                <Text style={styles.quickActionText}>➕ Thêm Account Manager</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickActionButton}>
                <Text style={styles.quickActionText}>👁️ Thêm Auditor</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickActionButton}>
                <Text style={styles.quickActionText}>🔄 Đồng bộ quyền</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}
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
  registrySection: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    margin: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  registryList: {
    flexDirection: 'row',
  },
  registryItem: {
    padding: 12,
    marginRight: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    minWidth: 120,
  },
  registryItemSelected: {
    backgroundColor: '#6366F1',
  },
  registryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  registryAddress: {
    fontSize: 10,
    color: '#6B7280',
    fontFamily: 'monospace',
    marginTop: 4,
  },
  section: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    margin: 20,
    marginTop: 0,
    borderRadius: 12,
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
    marginBottom: 16,
  },
  roleCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  roleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    borderLeftWidth: 4,
    paddingLeft: 12,
  },
  roleName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  roleDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  roleIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  permissionsList: {
    marginLeft: 16,
  },
  permissionItem: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 4,
  },
  addRoleForm: {
    gap: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  roleSelector: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  roleOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#F3F4F6',
  },
  roleOptionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  roleOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#10B981',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  userRoleCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userAddress: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    fontFamily: 'monospace',
  },
  youBadge: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: 'bold',
    marginLeft: 8,
  },
  rolesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  removeButton: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyRoles: {
    padding: 20,
    alignItems: 'center',
  },
  emptyRolesText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  quickActions: {
    gap: 8,
  },
  quickActionButton: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
  },
  quickActionText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  disconnectedState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  disconnectedTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#EF4444',
    marginBottom: 8,
  },
  disconnectedText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6B7280',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default RoleManagementScreen;
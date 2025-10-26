// File: src/screens/HomeScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import useWallet from '../hooks/useWalletConnect';
import { useGameFactory } from '../hooks/useGameFactory';
//import { useRegistry } from '../hooks/useGameRegistry';
import { ethers } from 'ethers';
// CORRECTED: Match with actual navigation structure
type RootStackParamList = {
  MainTabs: undefined;
  StudioManagement: undefined;
  GameRegistry: undefined;
  ManageAccounts: undefined;
  RoleManagement: undefined;
};

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;

interface FeatureCardProps {
  title: string;
  description: string;
  icon: string;
  onPress: () => void;
  color: string;
}

interface StatCardProps {
  number: number | string;
  label: string;
  onPress: () => void;
  color: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ title, description, icon, onPress, color }) => (
  <TouchableOpacity style={[styles.featureCard, { borderLeftColor: color }]} onPress={onPress}>
    <View style={styles.featureHeader}>
      <Text style={styles.featureIcon}>{icon}</Text>
      <Text style={styles.featureTitle}>{title}</Text>
    </View>
    <Text style={styles.featureDescription}>{description}</Text>
  </TouchableOpacity>
);

const StatCard: React.FC<StatCardProps> = ({ number, label, onPress, color }) => (
  <TouchableOpacity style={styles.statCard} onPress={onPress}>
    <Text style={[styles.statNumber, { color }]}>{number}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </TouchableOpacity>
);

// ✅ Tách hàm fetch accounts để tránh gọi hook trong loop
// ✅ SỬA: Thêm provider làm parameter
const fetchAccountsFromRegistry = async (registryAddress: string, provider: any): Promise<number> => {
  try {
    console.log(`📊 Đang lấy accounts từ registry: ${registryAddress}`);
    
    // ✅ SỬA: Dùng provider từ parameter thay vì gọi useWallet()
    if (!provider) return 0;
    
    const GameRegistryABI = require('../blockchains/GameAccountRegistry.json');
    const contract = new ethers.Contract(registryAddress, GameRegistryABI, provider);
    
    const accountIds = await contract.getAllAccountIds();
    console.log(`📈 Registry ${registryAddress} có ${accountIds.length} accounts`);
    return accountIds.length;
  } catch (error) {
    console.warn(`⚠️ Không thể lấy accounts từ registry ${registryAddress}:`, error);
    return 0;
  }
};

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { address, connected,provider } = useWallet();
  const { getMyStudios, getGameRegistriesByOwner } = useGameFactory(); // ✅ Bỏ factoryLoading không dùng

  const [stats, setStats] = useState({
    studios: 0,
    games: 0,
    accounts: 0
  });

  const [loading, setLoading] = useState(false);

  const formatAddress = (addr: string): string => {
    return addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : '';
  };

  // ✅ SỬA LỖI 3 & 4: Dùng useCallback cho fetchRealStats
   const fetchRealStats = useCallback(async () => {
    if (!connected || !address || !provider) {
      setStats({ studios: 0, games: 0, accounts: 0 });
      return;
    }

    try {
      setLoading(true);
      console.log('🔄 Bắt đầu fetch dữ liệu thật từ blockchain...');

      // 1. Lấy số lượng studios của user
      const myStudios = await getMyStudios();
      console.log(`🎯 Studios tìm thấy:`, myStudios);

      // 2. Lấy số lượng game registries của user
      const gameRegistries = await getGameRegistriesByOwner();
      console.log(`🎮 Game registries tìm thấy:`, gameRegistries);

      // 3. Tính tổng số accounts từ tất cả game registries
      let totalAccounts = 0;
      
      // ✅ SỬA: Truyền provider vào hàm fetchAccountsFromRegistry
      const accountPromises = gameRegistries.map(registry => 
        fetchAccountsFromRegistry(registry.contractAddr, provider)
      );
      
      const accountCounts = await Promise.all(accountPromises);
      totalAccounts = accountCounts.reduce((sum, count) => sum + count, 0);

      // Cập nhật stats với dữ liệu thật
      const newStats = {
        studios: myStudios.length,
        games: gameRegistries.length,
        accounts: totalAccounts
      };

      console.log('✅ Dữ liệu thật đã được cập nhật:', newStats);
      setStats(newStats);

    } catch (error) {
      console.error('❌ Lỗi khi fetch dữ liệu từ blockchain:', error);
      Alert.alert('Lỗi', 'Không thể tải dữ liệu từ blockchain. Vui lòng thử lại.');
      
      setStats({ studios: 0, games: 0, accounts: 0 });
    } finally {
      setLoading(false);
    }
  }, [connected, address, getMyStudios, getGameRegistriesByOwner, provider]);
  // ✅ Optimized: Fetch data khi connected thay đổi
  useEffect(() => {
    if (connected) {
      fetchRealStats();
    } else {
      // Reset stats khi disconnect
      setStats({ studios: 0, games: 0, accounts: 0 });
    }
  }, [connected, address, fetchRealStats]); // ✅ Thêm fetchRealStats vào dependencies

  // ✅ Refresh data khi focus screen
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (connected) {
        console.log('🔄 Refreshing data on screen focus...');
        fetchRealStats();
      }
    });

    return unsubscribe;
  }, [navigation, connected, fetchRealStats]); // ✅ Thêm fetchRealStats vào dependencies

  // CORRECTED: Use actual screen names from Navigation.tsx
  const features = [
    {
      title: 'Quản lý Studio',
      description: 'Đăng ký và quản lý studio của bạn',
      icon: '🏢',
      color: '#6366F1',
      onPress: () => navigation.navigate('StudioManagement'),
    },
    {
      title: 'Tạo Game Registry',
      description: 'Tạo registry mới cho game của bạn',
      icon: '🎮',
      color: '#10B981',
      onPress: () => navigation.navigate('GameRegistry'),
    },
    {
      title: 'Quản lý Accounts',
      description: 'Thêm và quản lý game accounts',
      icon: '👥',
      color: '#F59E0B',
      onPress: () => navigation.navigate('ManageAccounts'),
    },
    {
      title: 'Quản lý Roles',
      description: 'Phân quyền manager và auditor',
      icon: '🛡️',
      color: '#EF4444',
      onPress: () => navigation.navigate('RoleManagement'),
    },
  ];

  const statCards = [
    {
      number: loading ? '...' : stats.studios,
      label: 'Studio',
      onPress: () => navigation.navigate('StudioManagement'),
      color: '#6366F1'
    },
    {
      number: loading ? '...' : stats.games,
      label: 'Games',
      onPress: () => navigation.navigate('GameRegistry'),
      color: '#10B981'
    },
    {
      number: loading ? '...' : stats.accounts,
      label: 'Accounts',
      onPress: () => navigation.navigate('ManageAccounts'),
      color: '#F59E0B'
    },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.welcome}>Chào mừng!</Text>
        <Text style={styles.subtitle}>Quản lý blockchain game của bạn</Text>
        
        {connected ? (
          <View style={styles.walletInfo}>
            <Text style={styles.walletLabel}>Ví đang kết nối:</Text>
            <Text style={styles.walletAddress}>{formatAddress(address)}</Text>
            {loading && (
              <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
            )}
          </View>
        ) : (
          <View style={styles.walletInfo}>
            <Text style={styles.disconnectedText}>Chưa kết nối ví</Text>
          </View>
        )}
      </View>

      {/* Quick Stats - Now Clickable */}
      <View style={styles.statsContainer}>
        {statCards.map((stat, index) => (
          <StatCard
            key={index}
            number={stat.number}
            label={stat.label}
            onPress={stat.onPress}
            color={stat.color}
          />
        ))}
      </View>

      {/* Features Grid */}
      <View style={styles.featuresSection}>
        <Text style={styles.sectionTitle}>Tính năng chính</Text>
        <View style={styles.featuresGrid}>
          {features.map((feature, index) => (
            <FeatureCard
              key={index}
              title={feature.title}
              description={feature.description}
              icon={feature.icon}
              color={feature.color}
              onPress={feature.onPress}
            />
          ))}
        </View>
      </View>

      {/* Recent Activity */}
      <View style={styles.activitySection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Hoạt động gần đây</Text>
          <TouchableOpacity onPress={fetchRealStats} disabled={loading}>
            <Text style={[styles.refreshText, loading && styles.refreshDisabled]}>
              {loading ? 'Đang tải...' : '⟳ Làm mới'}
            </Text>
          </TouchableOpacity>
        </View>
        
        {connected ? (
          <View style={styles.activityContent}>
            {loading ? (
              <Text style={styles.loadingText}>Đang tải hoạt động...</Text>
            ) : stats.studios === 0 && stats.games === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateTitle}>Chưa có dữ liệu</Text>
                <Text style={styles.emptyStateText}>
                  Bắt đầu bằng cách tạo studio đầu tiên của bạn!
                </Text>
                <TouchableOpacity 
                  style={styles.createButton}
                  onPress={() => navigation.navigate('StudioManagement')}
                >
                  <Text style={styles.createButtonText}>Tạo Studio</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.activityList}>
                <Text style={styles.activityItem}>
                  🏢 Bạn có <Text style={styles.highlight}>{stats.studios}</Text> studio
                </Text>
                <Text style={styles.activityItem}>
                  🎮 Bạn có <Text style={styles.highlight}>{stats.games}</Text> game
                </Text>
                <Text style={styles.activityItem}>
                  👥 Tổng cộng <Text style={styles.highlight}>{stats.accounts}</Text> accounts
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.disconnectedState}>
            <Text style={styles.disconnectedText}>
              Kết nối ví để xem dữ liệu
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  welcome: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 16,
  },
  walletInfo: {
    marginTop: 8,
  },
  walletLabel: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  walletAddress: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
    fontFamily: 'monospace',
  },
  loadingText: {
    fontSize: 12,
    color: '#f59e0b',
    marginTop: 4,
    fontStyle: 'italic',
  },
  disconnectedText: {
    fontSize: 14,
    color: '#ef4444',
    fontStyle: 'italic',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    marginTop: -10,
  },
  statCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  featuresSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  refreshText: {
    color: '#6366f1',
    fontWeight: '500',
  },
  refreshDisabled: {
    color: '#94a3b8',
  },
  featuresGrid: {
    gap: 12,
  },
  featureCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  featureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  featureDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  activitySection: {
    padding: 20,
    paddingTop: 0,
  },
  activityContent: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyState: {
    alignItems: 'center',
    padding: 20,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#64748b',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 16,
  },
  createButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  activityList: {
    gap: 8,
  },
  activityItem: {
    fontSize: 14,
    color: '#64748b',
    paddingVertical: 4,
  },
  highlight: {
    fontWeight: 'bold',
    color: '#1e293b',
  },
  disconnectedState: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
});
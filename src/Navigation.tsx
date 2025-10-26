// File: src/navigation/Navigation.tsx
import React, { useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text } from 'react-native';

// Import all screens
import ConnectWalletScreen from './screens/ConnectWalletScreen';
import HomeScreen from './screens/HomeScreen';
import StudioManagementScreen from './screens/StudioManagementScreen';
import GameRegistryScreen from './screens/GameRegistryScreen';
import ManageAccountsScreen from './screens/ManageAccountsScreen';
import RoleManagementScreen from './screens/RoleManagementScreen';
import SettingsScreen from './screens/SettingsScreen';
import AccountDetailScreen from './screens/AccountDetailScreen';
import AboutScreen from './screens/AboutScreen';
import PrivacyPolicyScreen from './screens/PrivacyPolicyScreen';
import TermsOfServiceScreen from './screens/TermsOfServiceScreen';
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Custom Tab Icon Component
const TabIcon = ({
  name,
  focused,
  color,
  size,
}: {
  name: string;
  focused: boolean;
  color: string;
  size: number;
}) => {
  const getIcon = () => {
    switch (name) {
      case 'Home':
        return focused ? '🏠' : '📦';
      case 'Accounts':
        return focused ? '👥' : '👤';
      case 'Roles':
        return focused ? '🛡️' : '🔒';
      case 'Settings':
        return focused ? '⚙️' : '🔧';
      default:
        return '📱';
    }
  };

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size - 4, color }}>{getIcon()}</Text>
    </View>
  );
};

function MainTabs({
  onWalletDisconnected,
}: {
  onWalletDisconnected: () => void;
}) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => (
          <TabIcon
            name={route.name}
            focused={focused}
            color={color}
            size={size}
          />
        ),
        tabBarActiveTintColor: '#6366F1',
        tabBarInactiveTintColor: '#9CA3AF',
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Trang chủ' }}
      />
      <Tab.Screen
        name="Accounts"
        component={ManageAccountsScreen}
        options={{ title: 'Tài khoản' }}
      />
      <Tab.Screen
        name="Roles"
        component={RoleManagementScreen}
        options={{ title: 'Quyền' }}
      />
      <Tab.Screen name="Settings" options={{ title: 'Cài đặt' }}>
        {props => (
          <SettingsScreen
            {...props}
            onWalletDisconnected={onWalletDisconnected}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const [walletConnected, setWalletConnected] = useState(false);

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#6366F1' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      {!walletConnected ? (
        <Stack.Screen name="ConnectWallet" options={{ headerShown: false }}>
          {props => (
            <ConnectWalletScreen
              {...props}
              onWalletConnected={() => setWalletConnected(true)}
            />
          )}
        </Stack.Screen>
      ) : (
        <>
          {/* Main Tabs Navigator */}
          <Stack.Screen name="MainTabs" options={{ headerShown: false }}>
            {props => (
              <MainTabs
                {...props}
                onWalletDisconnected={() => setWalletConnected(false)}
              />
            )}
          </Stack.Screen>

          {/* Stack Screens - Accessible from anywhere */}
          <Stack.Screen
            name="StudioManagement"
            component={StudioManagementScreen}
            options={{ title: 'Quản lý Studio' }}
          />
          <Stack.Screen
            name="GameRegistry"
            component={GameRegistryScreen}
            options={{ title: 'Tạo Game Registry' }}
          />
          <Stack.Screen
            name="ManageAccounts"
            component={ManageAccountsScreen}
            options={{ title: 'Quản lý Accounts' }}
          />
          <Stack.Screen
            name="RoleManagement"
            component={RoleManagementScreen}
            options={{ title: 'Quản lý Roles' }}
          />
          <Stack.Screen
            name="About"
            component={AboutScreen}
            options={{ title: 'Hướng dẫn sử dụng' }}
          />
          <Stack.Screen
            name="PrivacyPolicy"
            component={PrivacyPolicyScreen}
            options={{ title: 'Chính sách bảo mật' }}
          />
          <Stack.Screen
            name="TermsOfService"
            component={TermsOfServiceScreen}
            options={{ title: 'Điều khoản dịch vụ' }}
          />
          <Stack.Screen name="AccountDetail" component={AccountDetailScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

import React from "react";
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ActivityIndicator 
} from "react-native";
import useWallet from "../hooks/useWalletConnect";

interface ConnectWalletScreenProps {
  onWalletConnected: () => void;
}

interface FeatureItemProps {
  icon: string;
  text: string;
}

const FeatureItem: React.FC<FeatureItemProps> = ({ icon, text }) => (
  <View style={styles.featureItem}>
    <Text style={styles.featureIcon}>{icon}</Text>
    <Text style={styles.featureText}>{text}</Text>
  </View>
);

const ConnectWalletScreen: React.FC<ConnectWalletScreenProps> = ({ 
  onWalletConnected 
}) => {
  const { address, connected, loading, connect, disconnect } = useWallet();

  const formatAddress = (addr: string): string => {
    return addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";
  };

  const handleGetStarted = (): void => {
    if (!connected) return; // Chỉ chạy nếu wallet connected
    onWalletConnected();
  };

  return (
    <View style={styles.container}>
      {/* --- Header --- */}
      <View style={styles.header}>
        <Text style={styles.emoji}>🎮</Text>
        <Text style={styles.title}>Game Account DApp</Text>
        <Text style={styles.subtitle}>Blockchain Gaming Platform</Text>
      </View>

      {/* --- Status --- */}
      <View style={styles.statusContainer}>
        <View 
          style={[
            styles.statusDot, 
            connected ? styles.statusConnected : styles.statusDisconnected
          ]} 
        />
        <Text style={styles.statusText}>
          {connected ? "Connected" : "Not Connected"}
        </Text>
      </View>

      {/* --- Main Card --- */}
      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {connected ? "Wallet Connected" : "Connect Your Wallet"}
          </Text>
          <Text style={styles.cardDescription}>
            {connected
              ? "Your Web3 wallet is successfully connected to the Game Account DApp"
              : "Connect your Web3 wallet to interact with the Game Account smart contracts"}
          </Text>

          <View style={styles.featuresGrid}>
            <FeatureItem icon="✅" text="Manage game accounts" />
            <FeatureItem icon="🔐" text="Secure blockchain storage" />
            <FeatureItem icon="📊" text="Track player progress" />
            <FeatureItem icon="⚡" text="Fast transactions" />
          </View>

          {connected && (
            <View style={styles.walletSection}>
              <Text style={styles.walletLabel}>Connected Wallet</Text>
              <Text style={styles.walletAddress}>{formatAddress(address)}</Text>
            </View>
          )}
        </View>

        {/* --- Action Buttons --- */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              connected ? styles.disconnectButton : styles.connectButton,
              loading && styles.buttonDisabled
            ]}
            onPress={connected ? disconnect : connect}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {connected ? "Disconnect Wallet" : "Connect Wallet"}
              </Text>
            )}
          </TouchableOpacity>

          {connected && (
            <TouchableOpacity
              style={[styles.actionButton, styles.registerButton]}
              onPress={handleGetStarted} // Sửa chỉ gọi handleGetStarted
            >
              <Text style={styles.buttonText}>Get Started</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

export default ConnectWalletScreen;

// --- styles giống cũ
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { alignItems: 'center', marginTop: 60 },
  emoji: { fontSize: 48 },
  title: { fontSize: 24, fontWeight: 'bold', marginTop: 8 },
  subtitle: { fontSize: 16, color: '#6B7280', marginTop: 4 },
  statusContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 20, justifyContent: 'center' },
  statusDot: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
  statusConnected: { backgroundColor: '#34D399' },
  statusDisconnected: { backgroundColor: '#F87171' },
  statusText: { fontSize: 14 },
  content: { flex: 1, padding: 16 },
  card: { backgroundColor: '#F3F4F6', borderRadius: 12, padding: 16 },
  cardTitle: { fontSize: 18, fontWeight: 'bold' },
  cardDescription: { fontSize: 14, color: '#6B7280', marginTop: 8 },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, justifyContent: 'space-between' },
  featureItem: { width: '48%', marginBottom: 12 },
  featureIcon: { fontSize: 24 },
  featureText: { fontSize: 14, marginTop: 4 },
  walletSection: { marginTop: 16, alignItems: 'center' },
  walletLabel: { fontSize: 12, color: '#6B7280' },
  walletAddress: { fontSize: 16, fontWeight: 'bold', marginTop: 4 },
  actionsContainer: { marginTop: 16 },
  actionButton: { paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginBottom: 12 },
  connectButton: { backgroundColor: '#6366F1' },
  disconnectButton: { backgroundColor: '#EF4444' },
  registerButton: { backgroundColor: '#10B981' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});

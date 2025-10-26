// File: src/hooks/useWalletConnect.ts
import { useState, useEffect, useMemo } from "react";
import { ethers } from "ethers";
import {
  useAppKit,
  useAppKitAccount,
  useAppKitProvider,
} from "@reown/appkit-ethers-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Define types
interface WalletProvider {
  disconnect?: () => Promise<void>;
}

interface UseWalletReturn {
  address: string;
  connected: boolean;
  loading: boolean; // ✅ THÊM loading
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  provider: ethers.BrowserProvider | null;
}

export default function useWallet(): UseWalletReturn {
  const { open } = useAppKit();
  const { address, isConnected } = useAppKitAccount();
  const { walletProvider } = useAppKitProvider();

  // State cục bộ để trigger UI
  const [connected, setConnected] = useState<boolean>(!!isConnected);
  const [loading, setLoading] = useState<boolean>(false); // ✅ THÊM loading state

  // Sync với AppKit
  useEffect(() => {
    setConnected(!!isConnected);
  }, [isConnected]);

  const provider = useMemo(() => {
    if (!walletProvider) return null;
    return new ethers.BrowserProvider(walletProvider as ethers.Eip1193Provider);
  }, [walletProvider]);

  const connect = async (): Promise<void> => {
    try {
      setLoading(true); // ✅ SET loading khi connect
      await open();
    } catch (err) {
      console.error("❌ Lỗi khi kết nối ví:", err);
    } finally {
      setLoading(false); // ✅ RESET loading
    }
  };

  const disconnect = async (): Promise<void> => {
    try {
      setLoading(true); // ✅ SET loading khi disconnect
      const typedWalletProvider = walletProvider as WalletProvider;
      if (typedWalletProvider?.disconnect) {
        await typedWalletProvider.disconnect();
        console.log("✅ Wallet disconnected via provider");
      }
      await AsyncStorage.removeItem("appkit:session");
      console.log("✅ Session cleared manually");
      // Bắt buộc update UI ngay
      setConnected(false);
    } catch (err) {
      console.error("❌ Lỗi khi ngắt kết nối ví:", err);
    } finally {
      setLoading(false); // ✅ RESET loading
    }
  };

  return {
    address: address ?? "",
    connected,
    loading, // ✅ TRẢ VỀ loading
    connect,
    disconnect,
    provider,
  };
}
// hooks/useAccountHistory.ts
import { useState, useCallback } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES } from '../blockchains/AddressContracts';
import useWallet from './useWalletConnect';
import GameAccountHistoryABI from '../blockchains/GameAccountHistory.json';

export interface AccountUpdate {
  updateType: string;
  oldValue: string;
  newValue: string;
  updatedBy: string;
  timestamp: number;
  notes: string;
  updateIndex: number;
}

export interface AccountHistoryHook {
  accountHistory: AccountUpdate[];
  loading: boolean;
  error: string | null;
  
  // Read functions
  getAccountHistory: (accountId: string) => Promise<AccountUpdate[]>;
  getAccountHistoryByType: (accountId: string, updateType: string) => Promise<AccountUpdate[]>;
  getAccountHistoryPaginated: (accountId: string, offset: number, limit: number) => Promise<AccountUpdate[]>;
  getAccountUpdateAtIndex: (accountId: string, index: number) => Promise<AccountUpdate>;
  getLatestAccountUpdate: (accountId: string) => Promise<AccountUpdate>;
  getAccountUpdateCount: (accountId: string) => Promise<number>;
  getCurrentUpdateIndex: (accountId: string) => Promise<number>;
  hasAccountHistory: (accountId: string) => Promise<boolean>;
  
  // Specialized history getters (đã có sẵn trong ABI)
  getOwnerHistory: (accountId: string) => Promise<AccountUpdate[]>;
  getStatusHistory: (accountId: string) => Promise<AccountUpdate[]>;
  getTierHistory: (accountId: string) => Promise<AccountUpdate[]>;
  getTrustScoreHistory: (accountId: string) => Promise<AccountUpdate[]>;
  getRegistrationHistory: (accountId: string) => Promise<AccountUpdate[]>;
  grantSelfRegistry: () => Promise<void>;
  // Write functions
  recordAccountUpdate: (
    accountId: string,
    updateType: string,
    oldValue: string,
    newValue: string,
    updatedBy: string,
    notes: string
  ) => Promise<void>;
  
  // Registry management
  addRegistry: (registryAddress: string) => Promise<void>;
  removeRegistry: (registryAddress: string) => Promise<void>;
  
  // Admin functions
  fixUpdateIndex: (accountId: string, correctIndex: number) => Promise<void>;
  
  // Role management
  grantRole: (role: string, account: string) => Promise<void>;
  revokeRole: (role: string, account: string) => Promise<void>;
  renounceRole: (role: string, account: string) => Promise<void>;
  hasRole: (role: string, account: string) => Promise<boolean>;
  getRoleAdmin: (role: string) => Promise<string>;
  
  clearError: () => void;
}

// Role constants từ ABI
export const ROLES = {
  DEFAULT_ADMIN_ROLE: '0x0000000000000000000000000000000000000000000000000000000000000000',
  REGISTRY_ROLE: ethers.keccak256(ethers.toUtf8Bytes('REGISTRY_ROLE')),
};

export const useAccountHistory = (): AccountHistoryHook => {
  const { address, provider } = useWallet();
  const [accountHistory, setAccountHistory] = useState<AccountUpdate[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const contractAddress = CONTRACT_ADDRESSES.GAME_ACCOUNT_HISTORY;

  const getContract = useCallback(async () => {
    if (!provider) throw new Error('Provider not available');
    if (!address) throw new Error('Chưa kết nối ví');
    const signer = await provider.getSigner();
    return new ethers.Contract(contractAddress, GameAccountHistoryABI, signer);
  }, [provider, address, contractAddress]);

  const getReadOnlyContract = useCallback(() => {
    if (!provider) throw new Error('Provider not available');
    return new ethers.Contract(contractAddress, GameAccountHistoryABI, provider);
  }, [provider, contractAddress]);

  const clearError = useCallback(() => setError(null), []);

  // === READ FUNCTIONS ===

  const getAccountHistory = useCallback(async (accountId: string): Promise<AccountUpdate[]> => {
    setLoading(true);
    setError(null);
    
    try {
      const contract = getReadOnlyContract();
      console.log(`📊 Getting account history for: ${accountId}`);
      
      const history = await contract.getAccountHistory(accountId);
      
      console.log('📊 Raw history data:', history);
      
      if (!history || history.length === 0) {
        console.log('ℹ️ No history records found');
        setAccountHistory([]);
        return [];
      }
      
      const formattedHistory: AccountUpdate[] = history.map((item: any) => ({
        updateType: String(item.updateType || ''),
        oldValue: String(item.oldValue || ''),
        newValue: String(item.newValue || ''),
        updatedBy: String(item.updatedBy || ''),
        timestamp: Number(item.timestamp || 0),
        notes: String(item.notes || ''),
        updateIndex: Number(item.updateIndex || 0)
      }));
      
      console.log('✅ Formatted history:', formattedHistory);
      setAccountHistory(formattedHistory);
      return formattedHistory;
    } catch (err: any) {
      console.error('❌ getAccountHistory error:', err);
      
      if (err.reason?.includes('No history found') || err.message?.includes('No history found')) {
        console.log('ℹ️ No history records found for this account');
        setAccountHistory([]);
        return [];
      }
      
      const errorMessage = err.reason || err.message || 'Failed to get account history';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getAccountHistoryByType = useCallback(async (
    accountId: string, 
    updateType: string
  ): Promise<AccountUpdate[]> => {
    setLoading(true);
    setError(null);
    
    try {
      const contract = getReadOnlyContract();
      const history = await contract.getAccountHistoryByType(accountId, updateType);
      
      if (!history || history.length === 0) {
        return [];
      }
      
      const formattedHistory: AccountUpdate[] = history.map((item: any) => ({
        updateType: String(item.updateType || ''),
        oldValue: String(item.oldValue || ''),
        newValue: String(item.newValue || ''),
        updatedBy: String(item.updatedBy || ''),
        timestamp: Number(item.timestamp || 0),
        notes: String(item.notes || ''),
        updateIndex: Number(item.updateIndex || 0)
      }));
      
      return formattedHistory;
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to get account history by type';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getAccountHistoryPaginated = useCallback(async (
    accountId: string, 
    offset: number, 
    limit: number
  ): Promise<AccountUpdate[]> => {
    setLoading(true);
    setError(null);
    
    try {
      const contract = getReadOnlyContract();
      const history = await contract.getAccountHistoryPaginated(accountId, offset, limit);
      
      if (!history || history.length === 0) {
        return [];
      }
      
      const formattedHistory: AccountUpdate[] = history.map((item: any) => ({
        updateType: String(item.updateType || ''),
        oldValue: String(item.oldValue || ''),
        newValue: String(item.newValue || ''),
        updatedBy: String(item.updatedBy || ''),
        timestamp: Number(item.timestamp || 0),
        notes: String(item.notes || ''),
        updateIndex: Number(item.updateIndex || 0)
      }));
      
      return formattedHistory;
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to get paginated account history';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getAccountUpdateAtIndex = useCallback(async (
    accountId: string, 
    index: number
  ): Promise<AccountUpdate> => {
    setLoading(true);
    setError(null);
    
    try {
      const contract = getReadOnlyContract();
      const update = await contract.getAccountUpdateAtIndex(accountId, index);
      
      const formattedUpdate: AccountUpdate = {
        updateType: String(update.updateType || ''),
        oldValue: String(update.oldValue || ''),
        newValue: String(update.newValue || ''),
        updatedBy: String(update.updatedBy || ''),
        timestamp: Number(update.timestamp || 0),
        notes: String(update.notes || ''),
        updateIndex: Number(update.updateIndex || 0)
      };
      
      return formattedUpdate;
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to get account update at index';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getLatestAccountUpdate = useCallback(async (accountId: string): Promise<AccountUpdate> => {
    setLoading(true);
    setError(null);
    
    try {
      const contract = getReadOnlyContract();
      const update = await contract.getLatestAccountUpdate(accountId);
      
      const formattedUpdate: AccountUpdate = {
        updateType: String(update.updateType || ''),
        oldValue: String(update.oldValue || ''),
        newValue: String(update.newValue || ''),
        updatedBy: String(update.updatedBy || ''),
        timestamp: Number(update.timestamp || 0),
        notes: String(update.notes || ''),
        updateIndex: Number(update.updateIndex || 0)
      };
      
      return formattedUpdate;
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to get latest account update';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getAccountUpdateCount = useCallback(async (accountId: string): Promise<number> => {
    try {
      const contract = getReadOnlyContract();
      const count = await contract.getAccountUpdateCount(accountId);
      return Number(count);
    } catch (err: any) {
      console.error('❌ getAccountUpdateCount error:', err);
      return 0;
    }
  }, [getReadOnlyContract]);

  const getCurrentUpdateIndex = useCallback(async (accountId: string): Promise<number> => {
    try {
      const contract = getReadOnlyContract();
      const index = await contract.getCurrentUpdateIndex(accountId);
      return Number(index);
    } catch (err: any) {
      console.error('❌ getCurrentUpdateIndex error:', err);
      return 0;
    }
  }, [getReadOnlyContract]);

  const hasAccountHistory = useCallback(async (accountId: string): Promise<boolean> => {
    try {
      const contract = getReadOnlyContract();
      const hasHistory = await contract.hasAccountHistory(accountId);
      return Boolean(hasHistory);
    } catch (err: any) {
      console.error('❌ hasAccountHistory error:', err);
      return false;
    }
  }, [getReadOnlyContract]);

  // === SPECIALIZED HISTORY GETTERS (từ ABI) ===

  const getOwnerHistory = useCallback(async (accountId: string): Promise<AccountUpdate[]> => {
    setLoading(true);
    try {
      const contract = getReadOnlyContract();
      const history = await contract.getOwnerHistory(accountId);
      
      if (!history || history.length === 0) {
        return [];
      }
      
      return history.map((item: any) => ({
        updateType: String(item.updateType || ''),
        oldValue: String(item.oldValue || ''),
        newValue: String(item.newValue || ''),
        updatedBy: String(item.updatedBy || ''),
        timestamp: Number(item.timestamp || 0),
        notes: String(item.notes || ''),
        updateIndex: Number(item.updateIndex || 0)
      }));
    } catch (err: any) {
      console.error('❌ getOwnerHistory error:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getStatusHistory = useCallback(async (accountId: string): Promise<AccountUpdate[]> => {
    setLoading(true);
    try {
      const contract = getReadOnlyContract();
      const history = await contract.getStatusHistory(accountId);
      
      if (!history || history.length === 0) {
        return [];
      }
      
      return history.map((item: any) => ({
        updateType: String(item.updateType || ''),
        oldValue: String(item.oldValue || ''),
        newValue: String(item.newValue || ''),
        updatedBy: String(item.updatedBy || ''),
        timestamp: Number(item.timestamp || 0),
        notes: String(item.notes || ''),
        updateIndex: Number(item.updateIndex || 0)
      }));
    } catch (err: any) {
      console.error('❌ getStatusHistory error:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getTierHistory = useCallback(async (accountId: string): Promise<AccountUpdate[]> => {
    setLoading(true);
    try {
      const contract = getReadOnlyContract();
      const history = await contract.getTierHistory(accountId);
      
      if (!history || history.length === 0) {
        return [];
      }
      
      return history.map((item: any) => ({
        updateType: String(item.updateType || ''),
        oldValue: String(item.oldValue || ''),
        newValue: String(item.newValue || ''),
        updatedBy: String(item.updatedBy || ''),
        timestamp: Number(item.timestamp || 0),
        notes: String(item.notes || ''),
        updateIndex: Number(item.updateIndex || 0)
      }));
    } catch (err: any) {
      console.error('❌ getTierHistory error:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getTrustScoreHistory = useCallback(async (accountId: string): Promise<AccountUpdate[]> => {
    setLoading(true);
    try {
      const contract = getReadOnlyContract();
      const history = await contract.getTrustScoreHistory(accountId);
      
      if (!history || history.length === 0) {
        return [];
      }
      
      return history.map((item: any) => ({
        updateType: String(item.updateType || ''),
        oldValue: String(item.oldValue || ''),
        newValue: String(item.newValue || ''),
        updatedBy: String(item.updatedBy || ''),
        timestamp: Number(item.timestamp || 0),
        notes: String(item.notes || ''),
        updateIndex: Number(item.updateIndex || 0)
      }));
    } catch (err: any) {
      console.error('❌ getTrustScoreHistory error:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  const getRegistrationHistory = useCallback(async (accountId: string): Promise<AccountUpdate[]> => {
    setLoading(true);
    try {
      const contract = getReadOnlyContract();
      const history = await contract.getRegistrationHistory(accountId);
      
      if (!history || history.length === 0) {
        return [];
      }
      
      return history.map((item: any) => ({
        updateType: String(item.updateType || ''),
        oldValue: String(item.oldValue || ''),
        newValue: String(item.newValue || ''),
        updatedBy: String(item.updatedBy || ''),
        timestamp: Number(item.timestamp || 0),
        notes: String(item.notes || ''),
        updateIndex: Number(item.updateIndex || 0)
      }));
    } catch (err: any) {
      console.error('❌ getRegistrationHistory error:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [getReadOnlyContract]);

  // === WRITE FUNCTIONS ===
const grantSelfRegistry = useCallback(async (): Promise<void> => {
  if (!address) throw new Error('Chưa kết nối ví');
  
  setLoading(true);
  setError(null);
  
  try {
    const contract = await getContract();
    
    // ✅ LẤY ROLE TỪ CONTRACT (cách tốt nhất)
    const REGISTRY_ROLE = await contract.REGISTRY_ROLE();
    const DEFAULT_ADMIN_ROLE = await contract.DEFAULT_ADMIN_ROLE();
    
    console.log('🔐 Role hashes:');
    console.log(' - REGISTRY_ROLE:', REGISTRY_ROLE);
    console.log(' - DEFAULT_ADMIN_ROLE:', DEFAULT_ADMIN_ROLE);
    
    // ✅ KIỂM TRA QUYỀN ADMIN TRƯỚC
    const isAdmin = await contract.hasRole(DEFAULT_ADMIN_ROLE, address);
    console.log('👑 Is admin?:', isAdmin);
    
    if (!isAdmin) {
      throw new Error('Bạn không có quyền ADMIN để cấp role');
    }
    
    // ✅ KIỂM TRA ĐÃ CÓ ROLE CHƯA
    const alreadyHasRole = await contract.hasRole(REGISTRY_ROLE, address);
    if (alreadyHasRole) {
      console.log('ℹ️ Bạn đã có REGISTRY_ROLE rồi');
      return;
    }
    
    console.log('🔐 Granting REGISTRY_ROLE to myself:', address);
    
    const tx = await contract.grantRole(REGISTRY_ROLE, address, {
      gasLimit: 100000,
    });
    
    console.log('✅ Grant role transaction sent:', tx.hash);
    
    // ✅ FIX: Chỉ await mà không gán vào biến
    await tx.wait();
    console.log('✅ REGISTRY_ROLE granted successfully');
    
  } catch (err: any) {
    console.error('❌ grantSelfRegistry error:', err);
    const errorMessage = err.reason || err.message || 'Failed to grant role';
    setError(errorMessage);
    throw new Error(errorMessage);
  } finally {
    setLoading(false);
  }
}, [address, getContract]);
 const recordAccountUpdate = useCallback(async (
  accountId: string,
  updateType: string,
  oldValue: string,
  newValue: string,
  updatedBy: string,
  notes: string
): Promise<void> => {
  if (!address) throw new Error('Chưa kết nối ví');
  
  setLoading(true);
  setError(null);
  
  try {
    const contract = await getContract();
    
    // ✅ KIỂM TRA QUYỀN TRƯỚC
    const REGISTRY_ROLE = await contract.REGISTRY_ROLE();
    const hasRegistryRole = await contract.hasRole(REGISTRY_ROLE, address);
    
    if (!hasRegistryRole) {
      console.log('⚠️ Chưa có REGISTRY_ROLE, đang cấp quyền...');
      
      // SỬ DỤNG grantSelfRegistry ĐỂ CẤP QUYỀN
      await grantSelfRegistry();
      console.log('✅ Đã cấp REGISTRY_ROLE thành công');
    }
    
    // ✅ CHUẨN HÓA ADDRESS
    let normalizedUpdatedBy = updatedBy;
    if (ethers.isAddress(updatedBy)) {
      normalizedUpdatedBy = ethers.getAddress(updatedBy);
    } else {
      normalizedUpdatedBy = address;
    }
    
    console.log('📝 Recording account update...');
    
    const tx = await contract.recordAccountUpdate(
      accountId,
      updateType,
      oldValue,
      newValue,
      normalizedUpdatedBy,
      notes,
      { gasLimit: 300000 }
    );
    
    console.log('✅ Transaction sent:', tx.hash);
    await tx.wait();
    console.log('✅ Account update recorded successfully');
  } catch (err: any) {
    console.error('❌ recordAccountUpdate error:', err);
    const errorMessage = err.reason || err.message || 'Failed to record account update';
    setError(errorMessage);
    throw new Error(errorMessage);
  } finally {
    setLoading(false);
  }
}, [address, getContract, grantSelfRegistry]); // ✅ THÊM grantSelfRegistry vào dependencies
  const addRegistry = useCallback(async (registryAddress: string): Promise<void> => {
    if (!address) throw new Error('Chưa kết nối ví');
    
    setLoading(true);
    setError(null);
    
    try {
      const contract = await getContract();
      const tx = await contract.addRegistry(registryAddress, {
        gasLimit: 100000,
      });
      await tx.wait();
      console.log('✅ Registry added successfully');
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to add registry';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [address, getContract]);

  const removeRegistry = useCallback(async (registryAddress: string): Promise<void> => {
    if (!address) throw new Error('Chưa kết nối ví');
    
    setLoading(true);
    setError(null);
    
    try {
      const contract = await getContract();
      const tx = await contract.removeRegistry(registryAddress, {
        gasLimit: 100000,
      });
      await tx.wait();
      console.log('✅ Registry removed successfully');
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to remove registry';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [address, getContract]);

  const fixUpdateIndex = useCallback(async (
    accountId: string,
    correctIndex: number
  ): Promise<void> => {
    if (!address) throw new Error('Chưa kết nối ví');
    
    setLoading(true);
    setError(null);
    
    try {
      const contract = await getContract();
      const tx = await contract.fixUpdateIndex(accountId, correctIndex, {
        gasLimit: 100000,
      });
      await tx.wait();
      console.log('✅ Update index fixed successfully');
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to fix update index';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [address, getContract]);

  // === ROLE MANAGEMENT ===

  const grantRole = useCallback(async (role: string, account: string): Promise<void> => {
    if (!address) throw new Error('Chưa kết nối ví');
    
    setLoading(true);
    setError(null);
    
    try {
      const contract = await getContract();
      const tx = await contract.grantRole(role, account, {
        gasLimit: 100000,
      });
      await tx.wait();
      console.log('✅ Role granted successfully');
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to grant role';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [address, getContract]);

  const revokeRole = useCallback(async (role: string, account: string): Promise<void> => {
    if (!address) throw new Error('Chưa kết nối ví');
    
    setLoading(true);
    setError(null);
    
    try {
      const contract = await getContract();
      const tx = await contract.revokeRole(role, account, {
        gasLimit: 100000,
      });
      await tx.wait();
      console.log('✅ Role revoked successfully');
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to revoke role';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [address, getContract]);

  const renounceRole = useCallback(async (role: string, account: string): Promise<void> => {
    if (!address) throw new Error('Chưa kết nối ví');
    
    setLoading(true);
    setError(null);
    
    try {
      const contract = await getContract();
      const tx = await contract.renounceRole(role, account, {
        gasLimit: 100000,
      });
      await tx.wait();
      console.log('✅ Role renounced successfully');
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Failed to renounce role';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [address, getContract]);

  const hasRole = useCallback(async (role: string, account: string): Promise<boolean> => {
    try {
      const contract = getReadOnlyContract();
      const result = await contract.hasRole(role, account);
      return Boolean(result);
    } catch (err: any) {
      console.error('❌ hasRole error:', err);
      return false;
    }
  }, [getReadOnlyContract]);

  const getRoleAdmin = useCallback(async (role: string): Promise<string> => {
    try {
      const contract = getReadOnlyContract();
      const adminRole = await contract.getRoleAdmin(role);
      return String(adminRole);
    } catch (err: any) {
      console.error('❌ getRoleAdmin error:', err);
      throw new Error('Failed to get role admin');
    }
  }, [getReadOnlyContract]);

  return {
    accountHistory,
    loading,
    error,
    getAccountHistory,
    getAccountHistoryByType,
    getAccountHistoryPaginated,
    getAccountUpdateAtIndex,
    getLatestAccountUpdate,
    getAccountUpdateCount,
    getCurrentUpdateIndex,
    hasAccountHistory,
    getOwnerHistory,
    getStatusHistory,
    getTierHistory,
    getTrustScoreHistory,
    getRegistrationHistory,
    grantSelfRegistry,
    recordAccountUpdate,
    addRegistry,
    removeRegistry,
    fixUpdateIndex,
    grantRole,
    revokeRole,
    renounceRole,
    hasRole,
    getRoleAdmin,
    clearError,
  };
};

export default useAccountHistory;
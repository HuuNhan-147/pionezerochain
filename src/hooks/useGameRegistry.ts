import { useCallback, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import useWallet from './useWalletConnect';
import GameRegistryABI from '../blockchains/GameAccountRegistry.json';

// Types
export interface AccountInfo {
  accountId: string;
  gameId: string;
  status: string;
  tier: string;
  trustScore: number;
  level: number;
  isActive: boolean;
  updatedAt: number;
}

export interface UseRegistryReturn {
  // State
  loading: boolean;
  error: string | null;

  // Account Management
  createAccount: (
    gameId: string,
    accountId: string,
    status: string,
    tier: string,
    trustScore: number
  ) => Promise<void>;
  
  updateAccountStatus: (accountId: string, newStatus: string) => Promise<void>;
  updateAccountTier: (accountId: string, newTier: string) => Promise<void>;
  updateAccountTrustScore: (accountId: string, newTrustScore: number) => Promise<void>;
  updateAccountLevel: (accountId: string, newLevel: number) => Promise<void>;
  activateAccount: (accountId: string) => Promise<void>;
  deactivateAccount: (accountId: string) => Promise<void>;

  // Getters
  getAccount: (accountId: string) => Promise<AccountInfo>;
  getAllAccounts: () => Promise<string[]>;
  getGameAccounts: (gameId: string) => Promise<string[]>;
  getAccountCount: () => Promise<number>;
  getGameAccountCount: (gameId: string) => Promise<number>;
  isAccountActive: (accountId: string) => Promise<boolean>;

  // Role Management
  grantManagerRole: (account: string) => Promise<void>;
  revokeManagerRole: (account: string) => Promise<void>;
  hasRole: (role: string, account: string) => Promise<boolean>;

  // Contract Management
  setHistoryContract: (contractAddress: string) => Promise<void>;
  getHistoryContract: () => Promise<string>;

  // Utility
  clearError: () => void;
}

export const useRegistry = (registryAddress: string): UseRegistryReturn => {
  const { provider, address } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validate registry address
  useEffect(() => {
    if (registryAddress && !ethers.isAddress(registryAddress)) {
      setError('Địa chỉ registry không hợp lệ');
    }
  }, [registryAddress]);

  // Get contract instances
  const getContract = useCallback(async () => {
    if (!provider) throw new Error('Provider not available');
    if (!address) throw new Error('Chưa kết nối ví');

    const signer = await provider.getSigner();
    return new ethers.Contract(registryAddress, GameRegistryABI, signer);
  }, [provider, registryAddress, address]);

  const getReadOnlyContract = useCallback(() => {
    if (!provider) throw new Error('Provider not available');
    return new ethers.Contract(registryAddress, GameRegistryABI, provider);
  }, [provider, registryAddress]);

  const clearError = useCallback(() => setError(null), []);

  // === UTILITY FUNCTIONS ===

  // ✅ SỬA: Sử dụng getAccount thay vì truy cập mapping trực tiếp
  const checkAccountExists = useCallback(async (accountId: string): Promise<boolean> => {
    try {
      const contract = getReadOnlyContract();
      await contract.getAccount(accountId); // ✅ Dùng hàm getAccount có sẵn
      return true;
    } catch (err: any) {
      // Nếu lỗi "Account not found" thì account không tồn tại
      if (err.reason?.includes('Account not found') || err.message?.includes('Account not found')) {
        return false;
      }
      console.error('❌ checkAccountExists error:', err);
      return false;
    }
  }, [getReadOnlyContract]);

  // ✅ THÊM: Hàm check quyền MANAGER_ROLE
  const checkManagerRole = useCallback(async (): Promise<boolean> => {
    try {
      if (!address) return false;
      const contract = getReadOnlyContract();
      const MANAGER_ROLE = ethers.keccak256(ethers.toUtf8Bytes('MANAGER_ROLE'));
      return await contract.hasRole(MANAGER_ROLE, address);
    } catch (err) {
      console.error('❌ checkManagerRole error:', err);
      return false;
    }
  }, [address, getReadOnlyContract]);

  // === ACCOUNT MANAGEMENT ===

  const createAccount = useCallback(async (
    gameId: string,
    accountId: string,
    status: string = 'ACTIVE',
    tier: string = 'BRONZE',
    trustScore: number = 50
  ): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔄 Creating account with:', { gameId, accountId, status, tier, trustScore });

      if (!gameId.trim()) throw new Error('Game ID không được để trống');
      if (!accountId.trim()) throw new Error('Account ID không được để trống');

      // ✅ KIỂM TRA QUYỀN TRƯỚC KHI THỰC HIỆN
      const hasRole = await checkManagerRole();
      if (!hasRole) {
        throw new Error('Bạn không có quyền MANAGER_ROLE để tạo account');
      }

      const accountExists = await checkAccountExists(accountId);
      if (accountExists) throw new Error(`Account "${accountId}" đã tồn tại`);

      const contract = await getContract();
      console.log('📝 Calling contract.createAccount...');
      
      // ✅ THÊM GAS LIMIT ĐỦ LỚN
      const tx = await contract.createAccount(
        gameId,
        accountId,
        status,
        tier,
        trustScore,
        { 
          gasLimit: 500000
        }
      );

      console.log('✅ Create account transaction sent:', tx.hash);
      console.log('⏳ Waiting for confirmation...');
      
      const receipt = await tx.wait();
      console.log('🎉 Transaction confirmed:', receipt);
      console.log('✅ Account created successfully');
    } catch (err: any) {
      console.error('❌ Create account error:', err);
      
      // ✅ XỬ LÝ LỖI CHI TIẾT
      let errorMsg = 'Lỗi khi tạo account';
      
      if (err.reason) {
        errorMsg = err.reason;
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      // ✅ PHÂN LOẠI LỖI CỤ THỂ
      if (err.reason?.includes('Account exists')) {
        errorMsg = 'Account ID đã tồn tại';
      } else if (err.reason?.includes('Invalid account ID')) {
        errorMsg = 'Account ID không hợp lệ';
      } else if (err.reason?.includes('Invalid game ID')) {
        errorMsg = 'Game ID không hợp lệ';
      } else if (err.code === 'CALL_EXCEPTION') {
        errorMsg = 'Contract call failed - có thể do không có quyền';
      } else if (err.message?.includes('user rejected transaction')) {
        errorMsg = 'Bạn đã từ chối giao dịch';
      } else if (err.message?.includes('insufficient funds')) {
        errorMsg = 'Không đủ gas fee';
      }
      
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract, checkAccountExists, checkManagerRole]);

  const updateAccountStatus = useCallback(async (
    accountId: string,
    newStatus: string
  ): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔄 Updating account status:', { accountId, newStatus });

      // ✅ KIỂM TRA QUYỀN TRƯỚC
      const hasRole = await checkManagerRole();
      if (!hasRole) {
        throw new Error('Bạn không có quyền cập nhật account');
      }

      const accountExists = await checkAccountExists(accountId);
      if (!accountExists) throw new Error(`Account "${accountId}" không tồn tại`);

      const contract = await getContract();
      const tx = await contract.updateStatus(accountId, newStatus, {
        gasLimit: 200000,
      });

      console.log('✅ Update status transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Account status updated successfully');
    } catch (err: any) {
      console.error('❌ Update account status error:', err);
      const errorMsg = err.reason || err.message || 'Lỗi khi cập nhật status';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract, checkAccountExists, checkManagerRole]);

  const updateAccountTier = useCallback(async (
    accountId: string,
    newTier: string
  ): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      const hasRole = await checkManagerRole();
      if (!hasRole) {
        throw new Error('Bạn không có quyền cập nhật account');
      }

      const accountExists = await checkAccountExists(accountId);
      if (!accountExists) throw new Error(`Account "${accountId}" không tồn tại`);

      const contract = await getContract();
      const tx = await contract.updateTier(accountId, newTier, {
        gasLimit: 200000,
      });

      console.log('✅ Update tier transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Account tier updated successfully');
    } catch (err: any) {
      console.error('❌ Update account tier error:', err);
      const errorMsg = err.reason || err.message || 'Lỗi khi cập nhật tier';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract, checkAccountExists, checkManagerRole]);

  const updateAccountTrustScore = useCallback(async (
    accountId: string,
    newTrustScore: number
  ): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      const hasRole = await checkManagerRole();
      if (!hasRole) {
        throw new Error('Bạn không có quyền cập nhật account');
      }

      const accountExists = await checkAccountExists(accountId);
      if (!accountExists) throw new Error(`Account "${accountId}" không tồn tại`);

      const contract = await getContract();
      const tx = await contract.updateTrustScore(accountId, newTrustScore, {
        gasLimit: 200000,
      });

      console.log('✅ Update trust score transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Account trust score updated successfully');
    } catch (err: any) {
      console.error('❌ Update account trust score error:', err);
      const errorMsg = err.reason || err.message || 'Lỗi khi cập nhật trust score';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract, checkAccountExists, checkManagerRole]);

  const updateAccountLevel = useCallback(async (
  accountId: string,
  newLevel: number
): Promise<void> => {
  try {
    setLoading(true);
    setError(null);

    // ✅ THÊM: Validate newLevel trước khi gọi contract
    if (typeof newLevel !== 'number' || isNaN(newLevel)) {
      throw new Error('Level phải là số hợp lệ');
    }

    // ✅ THÊM: Kiểm tra giá trị level hợp lệ
    if (newLevel < 0) {
      throw new Error('Level không thể nhỏ hơn 0');
    }

    // ✅ THÊM: Kiểm tra số nguyên
    if (!Number.isInteger(newLevel)) {
      throw new Error('Level phải là số nguyên');
    }

    // ✅ THÊM: Convert sang number để đảm bảo type
    const levelValue = Number(newLevel);

    console.log('🔍 [updateAccountLevel] Validating:', {
      accountId,
      newLevel,
      levelValue,
      type: typeof levelValue,
      isNaN: isNaN(levelValue),
      isInteger: Number.isInteger(levelValue)
    });

    const hasRole = await checkManagerRole();
    if (!hasRole) {
      throw new Error('Bạn không có quyền cập nhật account');
    }

    const accountExists = await checkAccountExists(accountId);
    if (!accountExists) throw new Error(`Account "${accountId}" không tồn tại`);

    const contract = await getContract();
    
    // ✅ THÊM: Estimate gas để kiểm tra trước
    try {
      const estimatedGas = await contract.updateLevel.estimateGas(accountId, levelValue);
      console.log('🔍 Gas estimated:', estimatedGas.toString());
    } catch (estimateErr: any) {
      console.error('❌ Gas estimation failed:', estimateErr);
      throw new Error(`Không thể update level: ${estimateErr.reason || estimateErr.message}`);
    }

    const tx = await contract.updateLevel(accountId, levelValue, {
      gasLimit: 200000,
    });

    console.log('✅ Update level transaction sent:', tx.hash);
    await tx.wait();
    console.log('✅ Account level updated successfully');
  } catch (err: any) {
    console.error('❌ Update account level error:', err);
    
    let errorMsg = 'Lỗi khi cập nhật level';
    
    if (err.reason) {
      errorMsg = err.reason;
    } else if (err.message) {
      errorMsg = err.message;
    }
    
    // ✅ THÊM: Xử lý lỗi cụ thể
    if (err.code === 'INVALID_ARGUMENT') {
      errorMsg = 'Giá trị level không hợp lệ';
    } else if (err.code === 'NUMERIC_FAULT') {
      errorMsg = 'Level vượt quá giới hạn cho phép';
    } else if (err.message?.includes('underflow')) {
      errorMsg = 'Level không thể là số âm';
    }
    
    setError(errorMsg);
    throw new Error(errorMsg);
  } finally {
    setLoading(false);
  }
}, [getContract, checkAccountExists, checkManagerRole]);

  const activateAccount = useCallback(async (accountId: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      const hasRole = await checkManagerRole();
      if (!hasRole) {
        throw new Error('Bạn không có quyền cập nhật account');
      }

      const accountExists = await checkAccountExists(accountId);
      if (!accountExists) throw new Error(`Account "${accountId}" không tồn tại`);

      const contract = await getContract();
      const tx = await contract.activateAccount(accountId, {
        gasLimit: 150000,
      });

      console.log('✅ Activate account transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Account activated successfully');
    } catch (err: any) {
      console.error('❌ Activate account error:', err);
      const errorMsg = err.reason || err.message || 'Lỗi khi kích hoạt account';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract, checkAccountExists, checkManagerRole]);

  const deactivateAccount = useCallback(async (accountId: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      const hasRole = await checkManagerRole();
      if (!hasRole) {
        throw new Error('Bạn không có quyền cập nhật account');
      }

      const accountExists = await checkAccountExists(accountId);
      if (!accountExists) throw new Error(`Account "${accountId}" không tồn tại`);

      const contract = await getContract();
      const tx = await contract.deactivateAccount(accountId, {
        gasLimit: 150000,
      });

      console.log('✅ Deactivate account transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Account deactivated successfully');
    } catch (err: any) {
      console.error('❌ Deactivate account error:', err);
      const errorMsg = err.reason || err.message || 'Lỗi khi hủy kích hoạt account';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract, checkAccountExists, checkManagerRole]);

  // === GETTERS ===

  const getAccount = useCallback(async (accountId: string): Promise<AccountInfo> => {
    try {
      const contract = getReadOnlyContract();
      const result = await contract.getAccount(accountId);

      return {
        accountId: result.accountId,
        gameId: result.gameId,
        status: result.status,
        tier: result.tier,
        trustScore: Number(result.trustScore),
        level: Number(result.level),
        isActive: result.isActive,
        updatedAt: Number(result.updatedAt),
      };
    } catch (err: any) {
      console.error('❌ getAccount error:', err);
      throw new Error(`Account "${accountId}" không tồn tại`);
    }
  }, [getReadOnlyContract]);

  const getAllAccounts = useCallback(async (): Promise<string[]> => {
    try {
      const contract = getReadOnlyContract();
      return await contract.getAllAccounts();
    } catch (err: any) {
      console.error('❌ getAllAccounts error:', err);
      return [];
    }
  }, [getReadOnlyContract]);

  const getGameAccounts = useCallback(async (gameId: string): Promise<string[]> => {
    try {
      const contract = getReadOnlyContract();
      return await contract.getGameAccounts(gameId);
    } catch (err: any) {
      console.error('❌ getGameAccounts error:', err);
      return [];
    }
  }, [getReadOnlyContract]);

  const getAccountCount = useCallback(async (): Promise<number> => {
    try {
      const contract = getReadOnlyContract();
      const count = await contract.getAccountCount();
      return Number(count);
    } catch (err: any) {
      console.error('❌ getAccountCount error:', err);
      return 0;
    }
  }, [getReadOnlyContract]);

  const getGameAccountCount = useCallback(async (gameId: string): Promise<number> => {
    try {
      const contract = getReadOnlyContract();
      const count = await contract.getGameAccountCount(gameId);
      return Number(count);
    } catch (err: any) {
      console.error('❌ getGameAccountCount error:', err);
      return 0;
    }
  }, [getReadOnlyContract]);

  const isAccountActive = useCallback(async (accountId: string): Promise<boolean> => {
    try {
      const contract = getReadOnlyContract();
      return await contract.isAccountActive(accountId);
    } catch (err: any) {
      console.error('❌ isAccountActive error:', err);
      return false;
    }
  }, [getReadOnlyContract]);

  // === ROLE MANAGEMENT ===

  const grantManagerRole = useCallback(async (account: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      if (!ethers.isAddress(account)) {
        throw new Error('Địa chỉ manager không hợp lệ');
      }

      const contract = await getContract();
      const tx = await contract.grantManagerRole(account, {
        gasLimit: 100000,
      });
      
      console.log('📝 Grant manager role transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Manager role granted successfully');
    } catch (err: any) {
      const errorMsg = err.reason || err.message || 'Lỗi khi grant manager role';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract]);

  const revokeManagerRole = useCallback(async (account: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      if (!ethers.isAddress(account)) {
        throw new Error('Địa chỉ manager không hợp lệ');
      }

      const contract = await getContract();
      const tx = await contract.revokeManagerRole(account, {
        gasLimit: 100000,
      });
      
      console.log('📝 Revoke manager role transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Manager role revoked successfully');
    } catch (err: any) {
      const errorMsg = err.reason || err.message || 'Lỗi khi revoke manager role';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract]);

  const hasRole = useCallback(async (role: string, account: string): Promise<boolean> => {
    try {
      const contract = getReadOnlyContract();
      return await contract.hasRole(role, account);
    } catch (err: any) {
      console.error('❌ hasRole error:', err);
      return false;
    }
  }, [getReadOnlyContract]);

  // === CONTRACT MANAGEMENT ===

  const setHistoryContract = useCallback(async (contractAddress: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      if (!ethers.isAddress(contractAddress)) {
        throw new Error('Địa chỉ history contract không hợp lệ');
      }

      const contract = await getContract();
      const tx = await contract.setHistoryContract(contractAddress, {
        gasLimit: 100000,
      });
      
      console.log('📝 Set history contract transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ History contract set successfully');
    } catch (err: any) {
      const errorMsg = err.reason || err.message || 'Lỗi khi set history contract';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [getContract]);

  const getHistoryContract = useCallback(async (): Promise<string> => {
    try {
      const contract = getReadOnlyContract();
      return await contract.historyContract();
    } catch (err: any) {
      console.error('❌ getHistoryContract error:', err);
      throw new Error('Lỗi khi lấy history contract address');
    }
  }, [getReadOnlyContract]);

  return {
    // State
    loading,
    error,

    // Account Management
    createAccount,
    updateAccountStatus,
    updateAccountTier,
    updateAccountTrustScore,
    updateAccountLevel,
    activateAccount,
    deactivateAccount,

    // Getters
    getAccount,
    getAllAccounts,
    getGameAccounts,
    getAccountCount,
    getGameAccountCount,
    isAccountActive,

    // Role Management
    grantManagerRole,
    revokeManagerRole,
    hasRole,

    // Contract Management
    setHistoryContract,
    getHistoryContract,

    // Utility
    clearError,
  };
};

export default useRegistry;
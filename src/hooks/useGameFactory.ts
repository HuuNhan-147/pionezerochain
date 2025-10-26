import { useCallback, useState } from 'react';
import { ethers } from 'ethers';
import useWallet from './useWalletConnect';
import GameAccountFactoryABI from '../blockchains/GameAccountFactory.json';
import { CONTRACT_ADDRESSES } from '../blockchains/AddressContracts';
import { StudioInfo, GameRegistry } from '../types/studio';

const FACTORY_ADDRESS = CONTRACT_ADDRESSES.GAME_ACCOUNT_FACTORY;

export const useGameFactory = () => {
  const { address, provider } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ✅ Hàm kiểm tra ABI
  const checkABI = useCallback(() => {
    console.log('🔍 [ABI Check] Checking GameAccountFactoryABI...');
    
    if (!GameAccountFactoryABI || GameAccountFactoryABI.length === 0) {
      throw new Error('ABI is empty or undefined');
    }
    
    // Tìm hàm createGameRegistry trong ABI
    const createGameRegistryFunc = GameAccountFactoryABI.find(
      (item: any) => item.name === 'createGameRegistry' && item.type === 'function'
    );
    
    if (!createGameRegistryFunc) {
      throw new Error('Hàm createGameRegistry không tìm thấy trong ABI');
    }
    
    console.log('✅ createGameRegistry function found in ABI:', {
      name: createGameRegistryFunc.name,
      inputs: createGameRegistryFunc.inputs,
      outputs: createGameRegistryFunc.outputs
    });
    
    return true;
  }, []);

const getContract = useCallback(async () => {
  if (!provider) throw new Error("Provider not available");
  
  // ✅ KIỂM TRA ABI TRƯỚC KHI TẠO CONTRACT
  checkABI();
  
  const signer = await provider.getSigner();
  
  console.log('🔍 [getContract] Creating contract with:', {
    factoryAddress: FACTORY_ADDRESS,
    signerAddress: await signer.getAddress()
  });
  
  const contract = new ethers.Contract(FACTORY_ADDRESS, GameAccountFactoryABI, signer);
  
  // ✅ TEST CONTRACT KẾT NỐI
  try {
    const owner = await contract.owner();
    console.log('✅ Contract connected, owner:', owner);
  } catch (err: unknown) {
    // ✅ XỬ LÝ KIỂU CHO ERROR
    let errorMessage = 'Unknown error';
    
    if (err instanceof Error) {
      errorMessage = err.message;
    } else if (typeof err === 'string') {
      errorMessage = err;
    } else if (err && typeof err === 'object' && 'message' in err) {
      errorMessage = String((err as any).message);
    }
    
    console.error('❌ Contract connection test failed:', err);
    throw new Error(`Không thể kết nối đến contract: ${errorMessage}`);
  }
  
  return contract;
}, [provider, checkABI]);

  const getReadOnlyContract = useCallback(() => {
    if (!provider) throw new Error("Provider not available");
    
    // ✅ KIỂM TRA ABI
    checkABI();
    
    return new ethers.Contract(FACTORY_ADDRESS, GameAccountFactoryABI, provider);
  }, [provider, checkABI]);
// ✅ Hàm helper để xử lý error unknown type
const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as any).message);
  }
  return String(error);
};
  // ✅ Hàm debug contract
  const debugContract = useCallback(async () => {
  try {
    console.log('🔍 [debugContract] Starting debug...');
    
    if (!provider) throw new Error('Provider not available');
    if (!address) throw new Error('Chưa kết nối ví');

    const contract = await getContract();
    console.log('✅ Contract created successfully');
    
    // ✅ CÁCH ĐƠN GIẢN: Kiểm tra trực tiếp hàm
    console.log('🔍 Checking contract functions...');
    
    // Kiểm tra hàm owner (luôn tồn tại)
    try {
      const owner = await contract.owner();
      console.log('✅ Contract owner:', owner);
    } catch (err) {
      console.error('❌ Cannot call owner():', getErrorMessage(err));
    }
    
    // Kiểm tra hàm createGameRegistry
    const hasCreateGameRegistry = typeof contract.createGameRegistry === 'function';
    console.log('🔍 createGameRegistry function exists:', hasCreateGameRegistry);
    
    if (hasCreateGameRegistry) {
      console.log('🔍 createGameRegistry function details:', {
        inputs: contract.interface.getFunction('createGameRegistry')?.inputs,
        outputs: contract.interface.getFunction('createGameRegistry')?.outputs
      });
    }

    // Kiểm tra network và balance
    const network = await provider.getNetwork();
    console.log('🔍 Network:', network.name, network.chainId);
    
    const balance = await provider.getBalance(address);
    console.log('🔍 User balance:', ethers.formatEther(balance));
    
    return true;
  } catch (err: unknown) {
    const errorMessage = getErrorMessage(err);
    console.error('❌ Contract debug failed:', errorMessage);
    return false;
  }
}, [getContract, provider, address]);
  // ✅ Lấy thông tin studio
  const getStudioInfo = useCallback(async (studioName: string): Promise<StudioInfo> => {
    try {
      const contract = getReadOnlyContract();
      const studioInfo = await contract.getStudioInfo(studioName);
      
      return {
        id: studioInfo.id,
        name: studioInfo.name,
        wallet: studioInfo.wallet,
        isRegistered: studioInfo.isRegistered
      };
    } catch (err: any) {
      if (err.code === 'CALL_EXCEPTION') {
        throw new Error(`Studio "${studioName}" không tồn tại`);
      }
      throw new Error(err.reason || err.message || 'Lỗi khi lấy thông tin studio');
    }
  }, [getReadOnlyContract]);

  // ✅ Lấy tất cả studios
  const getAllStudios = useCallback(async (): Promise<StudioInfo[]> => {
    try {
      const contract = getReadOnlyContract();
      const studios = await contract.getAllStudios();
      
      return studios.map((studio: any) => ({
        id: studio.id,
        name: studio.name,
        wallet: studio.wallet,
        isRegistered: studio.isRegistered
      }));
    } catch (err: any) {
      throw new Error(err.reason || err.message || 'Lỗi khi lấy danh sách studio');
    }
  }, [getReadOnlyContract]);

  // ✅ Lấy studios mà user sở hữu
  const getMyStudios = useCallback(async (): Promise<StudioInfo[]> => {
    if (!address) return [];
    
    try {
      const contract = getReadOnlyContract();
      const studios = await contract.getStudiosByOwner(address);
      
      if (!studios || studios.length === 0) {
        return [];
      }
      
      return studios.map((studio: any) => ({
        id: studio.id,
        name: studio.name,
        wallet: studio.wallet,
        isRegistered: studio.isRegistered
      }));
    } catch (err: any) {
      if (err.code === 'CALL_EXCEPTION') {
        console.log('No studios found for user - returning empty array');
        return [];
      }
      console.error('Error fetching my studios:', err);
      throw new Error(err.reason || err.message || 'Lỗi khi lấy danh sách studio của bạn');
    }
  }, [address, getReadOnlyContract]);

  // ✅ Kiểm tra quyền sở hữu studio
  const checkStudioOwnership = useCallback(async (studioName: string): Promise<boolean> => {
    if (!address) return false;
    
    try {
      const contract = getReadOnlyContract();
      return await contract.isStudioOwner(studioName, address);
    } catch {
      return false;
    }
  }, [address, getReadOnlyContract]);

  // ✅ Kiểm tra studio đã tồn tại chưa
  const checkStudioExists = useCallback(async (studioName: string): Promise<boolean> => {
    try {
      const contract = getReadOnlyContract();
      const studioInfo = await contract.getStudioInfo(studioName);
      
      if (studioInfo.isRegistered) {
        console.log(`🔍 Tìm thấy studio tồn tại: "${studioName}"`);
        return true;
      }
      return false;
    } catch (err: any) {
      if (err.code === 'CALL_EXCEPTION') {
        console.log(`🔍 Studio "${studioName}" chưa tồn tại - có thể đăng ký mới`);
        return false;
      }
      console.log(`⚠️ Lỗi khi kiểm tra studio:`, err);
      throw err;
    }
  }, [getReadOnlyContract]);

  // ✅ Đăng ký studio mới
  const registerStudio = async (name: string, wallet?: string): Promise<string> => {
    try {
      setLoading(true);
      setError(null);
      
      const contract = await getContract();
      const walletAddress = wallet || address;
      
      if (!walletAddress) {
        throw new Error('Không tìm thấy địa chỉ ví');
      }

      console.log(`🔄 Bắt đầu đăng ký studio: ${name}`);
      
      const tx = await contract.registerStudio(name, walletAddress, {
        gasLimit: 300000,
      });
      
      console.log(`📝 Transaction sent: ${tx.hash}`);
      
      const receipt = await Promise.race([
        tx.wait(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Transaction timeout after 60 seconds')), 60000)
        )
      ]);
      
      console.log(`✅ Transaction confirmed:`, receipt);
      
      // Lấy studioId từ event
      const event = receipt.logs?.find((log: any) => {
        try {
          const parsedLog = contract.interface.parseLog(log);
          return parsedLog?.name === 'StudioRegistered';
        } catch {
          return false;
        }
      });

      if (event) {
        const parsedEvent = contract.interface.parseLog(event);
        const studioId = parsedEvent?.args.studioId;
        console.log(`🎉 Studio registered successfully! ID: ${studioId}`);
        return studioId;
      }

      // Fallback: tự tính studioId từ name
      const studioId = ethers.keccak256(ethers.toUtf8Bytes(name));
      console.log(`🎉 Studio registered! ID (calculated): ${studioId}`);
      return studioId;
      
    } catch (err: any) {
      console.error('❌ Lỗi đăng ký studio:', err);
      
      let errorMsg = 'Lỗi không xác định';
      
      if (err.message?.includes('Transaction timeout')) {
        errorMsg = 'Giao dịch quá lâu. Vui lòng thử lại.';
      } else if (err.message?.includes('user rejected transaction')) {
        errorMsg = 'Bạn đã từ chối giao dịch.';
      } else if (err.message?.includes('insufficient funds')) {
        errorMsg = 'Không đủ gas fee. Vui lòng nạp thêm ETH.';
      } else if (err.reason) {
        if (err.reason.includes('Already registered')) {
          errorMsg = 'Studio này đã được đăng ký. Vui lòng chọn tên khác.';
        } else if (err.reason.includes('Name empty')) {
          errorMsg = 'Tên studio không được để trống.';
        } else if (err.reason.includes('Invalid wallet')) {
          errorMsg = 'Địa chỉ ví không hợp lệ.';
        } else {
          errorMsg = err.reason;
        }
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Chỉnh sửa studio
  const modifyStudio = async (currentName: string, newName: string, newWallet: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      const contract = await getContract();
      const tx = await contract.modifyStudio(currentName, newName, newWallet, {
        gasLimit: 200000,
      });
      await tx.wait();
      
      console.log(`✅ Studio "${currentName}" updated to "${newName}"`);
    } catch (err: any) {
      let errorMsg = 'Lỗi không xác định';
      
      if (err.reason) {
        if (err.reason.includes('Studio not registered')) {
          errorMsg = 'Studio không tồn tại hoặc chưa đăng ký.';
        } else if (err.reason.includes('Not authorized')) {
          errorMsg = 'Bạn không có quyền chỉnh sửa studio này.';
        } else {
          errorMsg = err.reason;
        }
      } else {
        errorMsg = err.message || 'Lỗi không xác định';
      }
      
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Hủy kích hoạt studio
  const deactivateStudio = async (studioName: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      const contract = await getContract();
      const tx = await contract.deactivateStudio(studioName, {
        gasLimit: 150000,
      });
      await tx.wait();
      
      console.log(`✅ Studio "${studioName}" deactivated`);
    } catch (err: any) {
      let errorMsg = 'Lỗi không xác định';
      
      if (err.reason) {
        if (err.reason.includes('Studio not registered')) {
          errorMsg = 'Studio không tồn tại hoặc chưa đăng ký.';
        } else if (err.reason.includes('Not authorized')) {
          errorMsg = 'Bạn không có quyền hủy kích hoạt studio này.';
        } else {
          errorMsg = err.reason;
        }
      } else {
        errorMsg = err.message || 'Lỗi không xác định';
      }
      
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Tạo game registry - ĐÃ SỬA LỖI
  const createGameRegistry = async (studioName: string, gameName: string, description: string): Promise<string> => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔍 [DEBUG] Starting createGameRegistry...', {
        studioName,
        gameName,
        description,
        factoryAddress: FACTORY_ADDRESS,
        userAddress: address
      });

      // ✅ BƯỚC 1: KIỂM TRA KẾT NỐI
      console.log('🔍 [DEBUG] Step 1: Testing contract connection...');
      const contractTest = await debugContract();
      if (!contractTest) {
        throw new Error('Không thể kết nối đến factory contract');
      }

      // ✅ BƯỚC 2: KIỂM TRA STUDIO
      console.log('🔍 [DEBUG] Step 2: Checking studio...');
      const studioExists = await checkStudioExists(studioName);
      console.log('🔍 Studio exists:', studioExists);
      
      if (!studioExists) {
        throw new Error(`Studio "${studioName}" không tồn tại. Vui lòng đăng ký studio trước.`);
      }

      // ✅ BƯỚC 3: KIỂM TRA QUYỀN
      console.log('🔍 [DEBUG] Step 3: Checking ownership...');
      const isOwner = await checkStudioOwnership(studioName);
      console.log('🔍 User is studio owner:', isOwner);
      
      if (!isOwner) {
        throw new Error(`Bạn không phải là owner của studio "${studioName}"`);
      }

      const contract = await getContract();
      
      console.log('🔍 [DEBUG] Step 4: Calling createGameRegistry...');
      
      // ✅ ESTIMATE GAS TRƯỚC
      let estimatedGas;
      try {
        estimatedGas = await contract.createGameRegistry.estimateGas(
          studioName, 
          gameName, 
          description
        );
        console.log('🔍 [DEBUG] Gas estimated:', estimatedGas.toString());
      } catch (estimateErr: any) {
        console.error('❌ [DEBUG] Gas estimation failed:', estimateErr);
        throw new Error(`Contract call sẽ revert: ${estimateErr.reason || estimateErr.message}`);
      }

      // ✅ GỌI TRANSACTION VỚI GAS LIMIT AN TOÀN
      const gasLimit = estimatedGas * 2n;
      console.log('🔍 [DEBUG] Calling with gasLimit:', gasLimit.toString());

      const tx = await contract.createGameRegistry(
        studioName, 
        gameName, 
        description, 
        { 
          gasLimit: gasLimit
        }
      );

      console.log('✅ [DEBUG] Transaction sent:', {
        hash: tx.hash,
        from: tx.from,
        to: tx.to,
        gasLimit: tx.gasLimit?.toString()
      });

      console.log('⏳ [DEBUG] Waiting for confirmation...');
      const receipt = await tx.wait();
      
      console.log('🎉 [DEBUG] Transaction confirmed:', {
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed?.toString(),
        status: receipt.status
      });

      // ✅ TÌM EVENT GameRegistryCreated
      console.log('🔍 [DEBUG] Looking for GameRegistryCreated event...');
      if (receipt.logs && receipt.logs.length > 0) {
        for (const log of receipt.logs) {
          try {
            const parsedLog = contract.interface.parseLog(log);
            console.log('🔍 [DEBUG] Found event:', parsedLog?.name);
            
            if (parsedLog?.name === 'GameRegistryCreated') {
              const contractAddr = parsedLog.args.contractAddr;
              console.log('🎮 [DEBUG] Game registry created at:', contractAddr);
              return contractAddr;
            }
          } catch {
            continue;
          }
        }
      }

      console.warn('⚠️ [DEBUG] GameRegistryCreated event not found in logs');
      
      // Fallback: kiểm tra contract creation
      if (receipt.contractAddress) {
        console.log('🔍 [DEBUG] Found contract address in receipt:', receipt.contractAddress);
        return receipt.contractAddress;
      }
      
      throw new Error('Không thể lấy contract address từ transaction');
      
    } catch (err: any) {
      console.error('❌ [DEBUG] Create game registry error:', err);

      let errorMsg = 'Lỗi khi tạo game registry';
      
      if (err.reason) {
        errorMsg = err.reason;
      } else if (err.message) {
        errorMsg = err.message;
      }

      // Phân loại lỗi chi tiết
      if (err.reason?.includes('Studio not registered')) {
        errorMsg = 'Studio không tồn tại. Vui lòng đăng ký studio trước.';
      } else if (err.reason?.includes('No permission') || err.reason?.includes('Not authorized')) {
        errorMsg = 'Bạn không có quyền tạo game registry cho studio này.';
      } else if (err.code === 'CALL_EXCEPTION') {
        errorMsg = 'Contract call bị revert. Kiểm tra studio name và quyền hạn.';
      } else if (err.code === 'INSUFFICIENT_FUNDS') {
        errorMsg = 'Không đủ gas fee. Vui lòng nạp thêm ETH.';
      } else if (err.code === 'UNPREDICTABLE_GAS_LIMIT') {
        errorMsg = 'Không thể estimate gas - studio không tồn tại hoặc không có quyền.';
      }

      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Lấy danh sách game registries (đơn giản - chỉ địa chỉ)
  const getGameRegistries = useCallback(async (studioName: string): Promise<string[]> => {
    try {
      const contract = getReadOnlyContract();
      return await contract.getGameRegistries(studioName);
    } catch (err: any) {
      if (err.code === 'CALL_EXCEPTION') {
        return [];
      }
      throw new Error(err.reason || err.message || 'Lỗi khi lấy danh sách game registries');
    }
  }, [getReadOnlyContract]);

  // ✅ Lấy danh sách game registries với đầy đủ thông tin
  const getAllGameRegistriesWithInfo = useCallback(async (studioName: string): Promise<GameRegistry[]> => {
    try {
      const contract = getReadOnlyContract();
      const registries = await contract.getAllGameRegistriesWithInfo(studioName);
      
      return registries.map((registry: any) => ({
        studioId: registry.studioId,
        contractAddr: registry.contractAddr,
        owner: registry.owner,
        name: registry.name,
        description: registry.description,
        index: Number(registry.index),
        createdAt: Number(registry.createdAt)
      }));
    } catch (err: any) {
      if (err.code === 'CALL_EXCEPTION') {
        return [];
      }
      throw new Error(err.reason || err.message || 'Lỗi khi lấy thông tin game registries');
    }
  }, [getReadOnlyContract]);

  // ✅ Lấy game registries theo owner
  const getGameRegistriesByOwner = useCallback(async (ownerAddress?: string): Promise<GameRegistry[]> => {
    const queryAddress = ownerAddress || address;
    
    if (!queryAddress) return [];
    if (!ethers.isAddress(queryAddress)) return [];

    try {
      const contract = getReadOnlyContract();
      const registries = await contract.getGameRegistriesByOwner(queryAddress);
      
      return registries.map((registry: any, index: number) => ({
        studioId: registry.studioId || '',
        contractAddr: registry.contractAddr || '',
        owner: registry.owner || queryAddress,
        name: registry.name || `Game ${index + 1}`,
        description: registry.description || '',
        index: registry.index ? Number(registry.index) : index,
        createdAt: registry.createdAt ? Number(registry.createdAt) : Math.floor(Date.now() / 1000)
      }));

    } catch (err: any) {
      if (err.code === 'CALL_EXCEPTION') {
        return [];
      }
      throw new Error(`Không thể lấy game registries: ${err.reason || err.message}`);
    }
  }, [address, getReadOnlyContract]);

  // ✅ Lấy thông tin chi tiết game registry
  const getGameRegistryInfo = useCallback(async (studioName: string, registryAddr: string): Promise<GameRegistry> => {
    try {
      const contract = getReadOnlyContract();
      const registryInfo = await contract.getGameRegistryInfo(studioName, registryAddr);
      
      return {
        studioId: registryInfo.studioId,
        contractAddr: registryInfo.contractAddr,
        owner: registryInfo.owner,
        name: registryInfo.name,
        description: registryInfo.description,
        index: Number(registryInfo.index),
        createdAt: Number(registryInfo.createdAt)
      };
    } catch (error: any) {
      console.error('Error getting game registry info:', error.message);
      
      return {
        studioId: '',
        contractAddr: registryAddr,
        owner: '',
        name: 'Unknown Game',
        description: '',
        index: 0,
        createdAt: Math.floor(Date.now() / 1000)
      };
    }
  }, [getReadOnlyContract]);

  return {
    // Studio Management
    registerStudio,
    getStudioInfo,
    getAllStudios,
    getMyStudios,
    checkStudioOwnership,
    modifyStudio,
    deactivateStudio,
    checkStudioExists,
    
    // Game Registry Management
    createGameRegistry,
    getGameRegistries,
    getAllGameRegistriesWithInfo,
    getGameRegistriesByOwner,
    getGameRegistryInfo,
    
    // ✅ Debug functions
    debugContract,
    checkABI,
    
    // State
    loading,
    error,
    clearError: () => setError(null)
  };
};
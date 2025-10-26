import 'react-native-gesture-handler';
import 'react-native-get-random-values';
import '@walletconnect/react-native-compat';
import React, { useEffect } from 'react';
import { Linking, } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createAppKit, defaultConfig, AppKit } from '@reown/appkit-ethers-react-native';
import { handleResponse } from '@coinbase/wallet-mobile-sdk';
import { PROJECT_ID } from '@env';
import { pionechain, zerochain } from '../src/utils/ChainUtils';

// 🧭 Import màn hình và Navigation
import Navigation from './Navigation';

// --- AppKit configuration ---
const projectId = PROJECT_ID;
const chains = [zerochain, pionechain];

const metadata = {
  name: 'PioneGameTrace DApp',
  description: 'Ứng dụng truy xuất nguồn gốc tài khoản game',
  url: 'https://pionegametrace.com',
  icons: ['https://pionegametrace.com/logo.png'],
  redirect: { native: 'pionewallet://' },
};

const config = defaultConfig({ metadata });

const clipboardClient = {
  setString: async (value: string) => Clipboard.setString(value),
};

const customWallets = [
  {
    id: 'com.companyname.swaptobe',
    name: 'Pione Wallet',
    homepage: 'https://pionewallet.com',
    image_url:
      'https://raw.githubusercontent.com/kietpio/assets/refs/heads/main/ecosystem/wallet.png',
    mobile_link: 'tobewallet://',
  },
];

// --- Initialize AppKit ---
createAppKit({
  projectId,
  metadata,
  chains,
  defaultChain: zerochain,
  config,
  customWallets,
  clipboardClient,
  features: {
    swaps: false,
    onramp: false,
    email: false,
    socials: false,
  },
});

export default function App() {
  useEffect(() => {
    // Handle deep links
    const handleDeepLink = (url: string) => {
      const handledBySdk = handleResponse(new URL(url));
      if (!handledBySdk) {
        console.log('Deep link handled by app:', url);
      }
    };

    Linking.getInitialURL().then((url) => url && handleDeepLink(url));

    const subscription = Linking.addEventListener('url', ({ url }) => handleDeepLink(url));

    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Navigation />
      </NavigationContainer>
      <AppKit />
    </SafeAreaProvider>
  );
}



import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { BrowserProvider, Contract, formatEther } from 'ethers';

const WalletContext = createContext(null);

export const useWallet = () => {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error('useWallet must be used inside a WalletProvider');
  }
  return ctx;
};

export function WalletProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [balancePol, setBalancePol] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');

  const hasMetaMask = typeof window !== 'undefined' && Boolean(window.ethereum);

  const syncAccountState = useCallback(async (selectedAddress) => {
    if (!window.ethereum || !selectedAddress) {
      setAccount(null);
      setBalancePol(null);
      return;
    }
    try {
      const provider = new BrowserProvider(window.ethereum);
      const net = await provider.getNetwork();
      const bal = await provider.getBalance(selectedAddress);
      setAccount(selectedAddress);
      setChainId(Number(net.chainId));
      setBalancePol(Number(formatEther(bal)).toFixed(4));
      setError('');
    } catch (err) {
      console.error('[WalletContext] Sync failed:', err);
    }
  }, []);

  useEffect(() => {
    if (!hasMetaMask) return;

    window.ethereum
      .request({ method: 'eth_accounts' })
      .then((accounts) => {
        if (accounts && accounts.length > 0) {
          syncAccountState(accounts[0]);
        }
      })
      .catch(() => {});

    const handleAccountsChanged = (accounts) => {
      if (accounts && accounts.length > 0) {
        syncAccountState(accounts[0]);
      } else {
        setAccount(null);
        setBalancePol(null);
      }
    };

    const handleChainChanged = () => {
      if (account) syncAccountState(account);
      else {
        window.ethereum.request({ method: 'eth_chainId' }).then((hex) => {
          setChainId(parseInt(hex, 16));
        }).catch(() => {});
      }
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);
    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, [hasMetaMask, account, syncAccountState]);

  const connectWallet = async () => {
    if (!hasMetaMask) {
      setError('MetaMask extension not detected in browser.');
      return null;
    }
    setConnecting(true);
    setError('');
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      if (accounts && accounts.length > 0) {
        await syncAccountState(accounts[0]);
        return accounts[0];
      }
      return null;
    } catch (err) {
      setError(err.message || 'Wallet connection rejected.');
      return null;
    } finally {
      setConnecting(false);
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    setBalancePol(null);
    setError('');
  };

  const switchToPolygonAmoy = async () => {
    if (!hasMetaMask) return;
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x13882' }],
      });
    } catch (switchErr) {
      if (switchErr.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: '0x13882',
              chainName: 'Polygon Amoy Testnet',
              nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
              rpcUrls: ['https://polygon-amoy-bor-rpc.publicnode.com'],
              blockExplorerUrls: ['https://amoy.polygonscan.com'],
            },
          ],
        });
      } else {
        throw switchErr;
      }
    }
    if (account) await syncAccountState(account);
  };

  const switchToLocalEvm = async () => {
    if (!hasMetaMask) return;
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x7a69' }],
      });
    } catch (switchErr) {
      if (switchErr.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: '0x7a69',
              chainName: 'Local Polygon EVM Node',
              nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
              rpcUrls: ['http://127.0.0.1:8545'],
            },
          ],
        });
      } else {
        throw switchErr;
      }
    }
    if (account) await syncAccountState(account);
  };

  const signRecordDisposal = async ({
    contractAddress,
    abi,
    deviceId,
    certificateNumber,
    certificateHash,
    recyclerId,
    disposalMethod,
  }) => {
    if (!hasMetaMask) {
      throw new Error('MetaMask is required for browser wallet signing.');
    }
    const provider = new BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const contract = new Contract(contractAddress, abi, signer);
    const tx = await contract.recordDisposal(
      deviceId,
      certificateNumber,
      certificateHash,
      recyclerId,
      disposalMethod
    );
    const receipt = await tx.wait();
    await syncAccountState(await signer.getAddress());
    return {
      txHash: receipt.hash,
      blockNumber: Number(receipt.blockNumber),
      gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : '0',
      from: await signer.getAddress(),
    };
  };

  const networkLabel =
    chainId === 80002
      ? 'Polygon Amoy (80002)'
      : chainId === 31337
        ? 'Local EVM (31337)'
        : chainId
          ? `Chain ${chainId}`
          : 'Not Connected';

  return (
    <WalletContext.Provider
      value={{
        hasMetaMask,
        account,
        balancePol,
        chainId,
        networkLabel,
        connecting,
        error,
        connectWallet,
        disconnectWallet,
        switchToPolygonAmoy,
        switchToLocalEvm,
        signRecordDisposal,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

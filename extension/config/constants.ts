// Base Sepolia Testnet
export const BASE_SEPOLIA_RPC = 'https://sepolia.base.org';
export const BASE_SEPOLIA_CHAIN_ID = '0x14a34';

// Arc Testnet
export const ARC_TESTNET_RPC = 'https://rpc.testnet.arc.network';
export const ARC_TESTNET_CHAIN_ID = '0x4cef52'; // 5042002 in decimal

// USDC Contract Addresses
export const USDC_ADDRESS: Record<string, string> = {
  'base-sepolia': '0x036CbD53842c5426634e7929541eC2318f3dCF7e', // Base Sepolia Testnet USDC
  'arc-testnet': '0x3600000000000000000000000000000000000000', // Arc Testnet USDC
};

// USDC ABI (minimal - transfer, balanceOf, decimals)
export const USDC_ABI = [
  'function balanceOf(address account) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
] as const;


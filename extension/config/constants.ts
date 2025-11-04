// Base Sepolia Testnet
export const BASE_SEPOLIA_RPC = 'https://sepolia.base.org';
export const BASE_SEPOLIA_CHAIN_ID = '0x14a34';

// Base Mainnet
export const BASE_MAINNET_RPC = 'https://mainnet.base.org';
export const BASE_MAINNET_CHAIN_ID = '0x2105';

// USDC Contract Addresses
export const USDC_ADDRESS: Record<string, string> = {
  'base-sepolia': '0x036CbD53842c5426634e7929541eC2318f3dCF7e', // Base Sepolia Testnet USDC
  base: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', // Base Mainnet USDC
};

// USDC ABI (minimal - transfer, balanceOf, decimals)
export const USDC_ABI = [
  'function balanceOf(address account) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
] as const;


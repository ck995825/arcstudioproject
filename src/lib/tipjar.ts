import { getAddress, parseAbi } from 'viem'

export const TARGET_CHAIN_ID = 5042002

const rawAddress = import.meta.env.VITE_TIPJAR_ADDRESS as string | undefined
const rawBlock = import.meta.env.VITE_TIPJAR_DEPLOY_BLOCK as string | undefined

/** Deployed TipJar contract on Arc Testnet. Undefined when the env var is not set. */
export const TIPJAR_ADDRESS = rawAddress ? getAddress(rawAddress) : undefined

/** Block the contract was deployed at: the earliest block worth scanning for tips. */
export const TIPJAR_DEPLOY_BLOCK = rawBlock ? BigInt(rawBlock) : 0n

export const MAX_MESSAGE_BYTES = 140

export const tipJarAbi = parseAbi([
  'function tip(uint256 amount, string message)',
  'function owner() view returns (address)',
  'function totalTipped() view returns (uint256)',
  'function tipCount() view returns (uint256)',
  'event Tipped(address indexed tipper, uint256 amount, string message)',
])

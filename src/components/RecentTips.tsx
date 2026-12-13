import { useQuery } from '@tanstack/react-query'
import { usePublicClient, useReadContract } from 'wagmi'
import { Heart } from 'lucide-react'
import { Amount, usdcDecimalsFor } from '@/onchain-money'
import { TARGET_CHAIN_ID, TIPJAR_ADDRESS, TIPJAR_DEPLOY_BLOCK, tipJarAbi } from '@/lib/tipjar'

// How many blocks back to look for recent tips (never earlier than the deploy block).
const LOOKBACK_BLOCKS = 5000n
const MAX_SHOWN = 5

const glassCard: React.CSSProperties = {
  background: 'rgba(255,255,255,0.64)',
  backdropFilter: 'blur(24px) saturate(180%)',
  WebkitBackdropFilter: 'blur(24px) saturate(180%)',
  border: '1px solid rgba(255,255,255,0.68)',
  boxShadow: '0 8px 32px rgba(18,45,69,0.08), inset 0 1px 0 rgba(255,255,255,0.55)',
}

const fmt = (raw: bigint) => Amount.fromRaw(raw, usdcDecimalsFor(TARGET_CHAIN_ID)).toFixed(2)
const short = (a: string) => `${a.slice(0, 6)}...${a.slice(-4)}`

interface TipRow {
  key: string
  tipper: string
  amount: bigint
  message: string
}

export function RecentTips({ refreshKey }: { refreshKey: string | undefined }) {
  const client = usePublicClient({ chainId: TARGET_CHAIN_ID })

  const total = useReadContract({
    address: TIPJAR_ADDRESS,
    abi: tipJarAbi,
    functionName: 'totalTipped',
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!TIPJAR_ADDRESS, refetchInterval: 15000 },
  })
  const count = useReadContract({
    address: TIPJAR_ADDRESS,
    abi: tipJarAbi,
    functionName: 'tipCount',
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!TIPJAR_ADDRESS, refetchInterval: 15000 },
  })

  const tips = useQuery({
    queryKey: ['tips', TIPJAR_ADDRESS, refreshKey],
    enabled: !!client && !!TIPJAR_ADDRESS,
    refetchInterval: 15000,
    queryFn: async (): Promise<TipRow[]> => {
      if (!client || !TIPJAR_ADDRESS) return []
      const head = await client.getBlockNumber()
      const floor = head > LOOKBACK_BLOCKS ? head - LOOKBACK_BLOCKS : 0n
      const fromBlock = floor > TIPJAR_DEPLOY_BLOCK ? floor : TIPJAR_DEPLOY_BLOCK
      const logs = await client.getContractEvents({
        address: TIPJAR_ADDRESS,
        abi: tipJarAbi,
        eventName: 'Tipped',
        fromBlock,
        toBlock: head,
      })
      return logs
        .slice(-MAX_SHOWN)
        .reverse()
        .map((l) => ({
          key: `${l.transactionHash}-${l.logIndex}`,
          tipper: l.args.tipper ?? '',
          amount: l.args.amount ?? 0n,
          message: l.args.message ?? '',
        }))
    },
  })

  if (!TIPJAR_ADDRESS) return null

  return (
    <div className="rounded-2xl p-5 mt-4" style={glassCard}>
      <div className="flex items-end justify-between mb-3">
        <h2 className="text-sm font-semibold" style={{ color: '#122d45', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          Recent tips
        </h2>
        <p className="text-xs tabular-nums" style={{ color: '#5a6a7a' }}>
          {count.data !== undefined ? `${count.data.toString()} tips` : '...'}
          {total.data !== undefined ? ` · $${fmt(total.data)} USDC` : ''}
        </p>
      </div>

      {tips.isLoading ? (
        <p className="text-sm" style={{ color: '#9aabb8' }}>Loading tips...</p>
      ) : tips.isError ? (
        <p className="text-sm" style={{ color: '#9aabb8' }}>Could not load recent tips right now.</p>
      ) : (tips.data ?? []).length === 0 ? (
        <p className="text-sm" style={{ color: '#9aabb8' }}>No tips yet. Be the first to send one.</p>
      ) : (
        <ul className="space-y-2">
          {(tips.data ?? []).map((t) => (
            <li
              key={t.key}
              className="rounded-xl px-3 py-2.5"
              style={{ background: 'rgba(255,255,255,0.46)', border: '1px solid rgba(255,255,255,0.56)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-mono" style={{ color: '#5a6a7a' }}>
                  <Heart size={12} color="#f05c6b" fill="#f05c6b" />
                  {short(t.tipper)}
                </span>
                <span className="text-sm font-semibold tabular-nums" style={{ color: '#122d45' }}>
                  ${fmt(t.amount)}
                </span>
              </div>
              {t.message && (
                <p className="mt-1 text-sm text-pretty break-words" style={{ color: '#122d45' }}>
                  {t.message}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

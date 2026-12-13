import { useEffect, useRef, useState } from 'react'
import {
  useAccount,
  useReadContract,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi'
import { erc20Abi } from 'viem'
import { ConnectKitButton } from 'connectkit'
import { Heart, ExternalLink, Copy, Check, Coffee } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { toast } from 'sonner'
import { getUsdc, buildTxExplorerUrl } from '@/onchain-facts'
import { Amount, parseAmount, usdcDecimalsFor } from '@/onchain-money'
import { MAX_MESSAGE_BYTES, TARGET_CHAIN_ID, TIPJAR_ADDRESS, tipJarAbi } from '@/lib/tipjar'
import { RecentTips } from '@/components/RecentTips'

const usdcFact = getUsdc(TARGET_CHAIN_ID)
if (!usdcFact) throw new Error('USDC not found on Arc Testnet')
const USDC_ADDRESS = usdcFact.address as `0x${string}`

const CREATOR_NAME = 'Chanda Kumari'
const CREATOR_BIO = 'I built my first onchain app without writing any code. If you want to support me, send a small USDC tip.'

const PRESET_AMOUNTS = ['0.01', '0.05', '0.10', '0.25']

const glass = {
  card: {
    background: 'rgba(255,255,255,0.64)',
    backdropFilter: 'blur(24px) saturate(180%)',
    WebkitBackdropFilter: 'blur(24px) saturate(180%)',
    border: '1px solid rgba(255,255,255,0.68)',
    boxShadow: '0 8px 32px rgba(18,45,69,0.08), inset 0 1px 0 rgba(255,255,255,0.55)',
  } as React.CSSProperties,
  inner: {
    background: 'rgba(255,255,255,0.46)',
    border: '1px solid rgba(255,255,255,0.56)',
  } as React.CSSProperties,
}

const spectral = 'linear-gradient(90deg, #5fbeff, #af8ff4, #f05c6b, #ffcd83, #7ef1b3)'

const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`

function parseOnchainError(error: unknown): string | null {
  const msg = (error as { message?: string })?.message?.toLowerCase() ?? ''
  if (msg.includes('user rejected') || (error as { code?: number })?.code === 4001) return null
  if (msg.includes('insufficient') || msg.includes('exceeds balance'))
    return 'Insufficient balance. Please add funds and try again.'
  if (msg.includes('reverted')) return 'Transaction failed. Please try again.'
  if (msg.includes('network') || msg.includes('timeout')) return 'Network error. Check your connection and retry.'
  return 'Something went wrong. Please try again.'
}

/** Shows one toast per new error; a rejected signature is not an error. */
function useErrorToast(error: unknown) {
  const last = useRef<unknown>(null)
  useEffect(() => {
    if (!error) {
      last.current = null
      return
    }
    if (error === last.current) return
    last.current = error
    const text = parseOnchainError(error)
    if (text) toast.error(text)
  }, [error])
}

export default function App() {
  const { address, isConnected, chainId } = useAccount()
  const { switchChain, isPending: isSwitching } = useSwitchChain()
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)

  const isWrongChain = isConnected && chainId !== TARGET_CHAIN_ID
  const connectedOnTarget = isConnected && !isWrongChain

  // ── reads ────────────────────────────────────────────────────────────────
  const owner = useReadContract({
    address: TIPJAR_ADDRESS,
    abi: tipJarAbi,
    functionName: 'owner',
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!TIPJAR_ADDRESS },
  })
  const recipient = owner.data

  const balance = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [address ?? '0x0000000000000000000000000000000000000000'],
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!address },
  })

  const allowance = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [
      address ?? '0x0000000000000000000000000000000000000000',
      TIPJAR_ADDRESS ?? '0x0000000000000000000000000000000000000000',
    ],
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!address && !!TIPJAR_ADDRESS },
  })

  // ── input validation ─────────────────────────────────────────────────────
  // plain decimal with at most 6 fraction digits (USDC precision), greater than zero
  const isValidAmount = /^(\d+\.?\d{0,6}|\.\d{1,6})$/.test(amount) && parseFloat(amount) > 0
  const amountRaw = isValidAmount ? parseAmount(TARGET_CHAIN_ID, amount).raw : 0n
  const messageBytes = new TextEncoder().encode(message).length
  const messageTooLong = messageBytes > MAX_MESSAGE_BYTES

  const balanceRaw = balance.data
  const insufficient = balanceRaw !== undefined && amountRaw > balanceRaw
  const needsApproval = amountRaw > 0n && (allowance.data ?? 0n) < amountRaw

  const balanceFormatted =
    balanceRaw !== undefined
      ? Amount.fromRaw(balanceRaw, usdcDecimalsFor(TARGET_CHAIN_ID)).toFixed(2)
      : null

  // ── writes ───────────────────────────────────────────────────────────────
  const approve = useWriteContract()
  const tip = useWriteContract()
  const approveReceipt = useWaitForTransactionReceipt({ hash: approve.data })
  const tipReceipt = useWaitForTransactionReceipt({ hash: tip.data })

  useErrorToast(approve.error)
  useErrorToast(tip.error)

  const refetchAllowance = allowance.refetch
  const refetchBalance = balance.refetch
  useEffect(() => {
    if (approveReceipt.isSuccess) void refetchAllowance()
  }, [approveReceipt.isSuccess, refetchAllowance])
  useEffect(() => {
    if (tipReceipt.isSuccess) {
      void refetchBalance()
      void refetchAllowance()
    }
  }, [tipReceipt.isSuccess, refetchBalance, refetchAllowance])

  const isApproving = approve.isPending || (!!approve.data && approveReceipt.isLoading)
  const isTipping = tip.isPending || (!!tip.data && tipReceipt.isLoading)
  const busy = isApproving || isTipping

  const handleApprove = () => {
    if (!TIPJAR_ADDRESS || amountRaw === 0n) return
    approve.writeContract({
      address: USDC_ADDRESS,
      abi: erc20Abi,
      functionName: 'approve',
      args: [TIPJAR_ADDRESS, amountRaw],
      chainId: TARGET_CHAIN_ID,
    })
  }

  const handleTip = () => {
    if (!TIPJAR_ADDRESS || amountRaw === 0n) return
    tip.writeContract({
      address: TIPJAR_ADDRESS,
      abi: tipJarAbi,
      functionName: 'tip',
      args: [amountRaw, message.trim()],
      chainId: TARGET_CHAIN_ID,
    })
  }

  const handleCopy = async () => {
    if (!recipient) return
    await navigator.clipboard.writeText(recipient)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Address copied!')
  }

  const handleReset = () => {
    approve.reset()
    tip.reset()
    setAmount('')
    setMessage('')
  }

  const canSubmit = isValidAmount && !messageTooLong && !insufficient && !busy

  return (
    <div
      className="relative min-h-dvh overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #f9f9fc 0%, #fffcf7 52%, #fbf7f2 100%)', fontFamily: "'DM Sans', sans-serif" }}
    >
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div style={{ position: 'absolute', top: '6%', left: '4%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(133,177,237,0.22) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div style={{ position: 'absolute', bottom: '10%', right: '6%', width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,131,0.20) 0%, transparent 70%)', filter: 'blur(58px)' }} />
      </div>

      <div className="relative z-10 mx-auto max-w-md px-4 pb-12 pt-6">
        <header className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Coffee size={20} style={{ color: '#122d45' }} />
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, color: '#122d45', letterSpacing: '-0.02em' }}>
              Tip Jar
            </span>
          </div>
          <ConnectKitButton />
        </header>

        {/* creator card */}
        <div className="rounded-2xl p-5 mb-4" style={glass.card}>
          <div className="rounded-full mb-4" style={{ height: 3, background: spectral }} />
          <div className="flex items-start gap-4">
            <div
              className="flex-shrink-0 rounded-full flex items-center justify-center text-white font-bold text-lg"
              style={{ width: 56, height: 56, background: 'linear-gradient(135deg, #5fbeff 0%, #af8ff4 100%)' }}
            >
              {CREATOR_NAME.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-balance" style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, color: '#122d45', letterSpacing: '-0.02em' }}>
                {CREATOR_NAME}
              </h1>
              <p className="text-sm mt-1 text-pretty" style={{ color: '#5a6a7a', lineHeight: 1.5 }}>
                {CREATOR_BIO}
              </p>
            </div>
          </div>

          {recipient && (
            <div className="mt-4 flex items-center gap-2 rounded-xl px-3 py-2" style={glass.inner}>
              <TokenUSDC variant="branded" size={16} />
              <span className="flex-1 text-xs font-mono truncate" style={{ color: '#5a6a7a' }}>
                {formatAddress(recipient)}
              </span>
              <button
                onClick={() => { void handleCopy() }}
                className="flex items-center gap-1 text-xs font-medium rounded-lg px-2 py-1 transition-opacity hover:opacity-70"
                style={{ color: '#122d45' }}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>

        {/* tip card */}
        <div className="rounded-2xl p-5" style={glass.card}>
          {tipReceipt.isSuccess ? (
            <div className="text-center py-4">
              <div
                className="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center"
                style={{ background: 'rgba(126,241,179,0.18)', border: '1.5px solid rgba(126,241,179,0.6)' }}
              >
                <Heart size={28} fill="#22c55e" color="#22c55e" />
              </div>
              <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 700, color: '#122d45' }}>
                Thank you!
              </h2>
              <p className="text-sm mt-1 mb-4" style={{ color: '#5a6a7a' }}>
                Your tip was sent.
              </p>
              {tip.data && (
                <a
                  href={buildTxExplorerUrl(TARGET_CHAIN_ID, tip.data)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium mb-4"
                  style={{ color: '#5fbeff' }}
                >
                  View on explorer <ExternalLink size={12} />
                </a>
              )}
              <button
                onClick={handleReset}
                className="w-full rounded-xl py-3 text-sm font-semibold"
                style={{ background: '#122d45', color: 'white' }}
              >
                Send another tip
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-sm font-semibold mb-3" style={{ color: '#122d45', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Send a tip
              </h2>

              {isConnected && balanceFormatted !== null && (
                <div className="mb-3 text-xs" style={{ color: '#5a6a7a' }}>
                  Your balance:{' '}
                  <span className="font-semibold tabular-nums" style={{ color: '#122d45' }}>${balanceFormatted} USDC</span>
                </div>
              )}

              <div className="grid grid-cols-4 gap-2 mb-3">
                {PRESET_AMOUNTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => setAmount(p)}
                    className="rounded-xl py-2.5 text-sm font-semibold tabular-nums transition-all"
                    style={
                      amount === p
                        ? { background: '#122d45', color: 'white', border: '1.5px solid #122d45' }
                        : { ...glass.inner, color: '#122d45', border: '1.5px solid rgba(255,255,255,0.56)' }
                    }
                  >
                    ${p}
                  </button>
                ))}
              </div>

              <div className="relative mb-3">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold" style={{ color: '#122d45' }}>$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Custom amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.trim())}
                  className="w-full rounded-xl pl-7 pr-3 py-3 text-sm outline-none tabular-nums"
                  style={{ ...glass.inner, color: '#122d45' }}
                  aria-label="Tip amount in USDC"
                />
              </div>

              <div className="mb-4">
                <textarea
                  placeholder="Add a message (optional)"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl px-3 py-3 text-sm outline-none resize-none"
                  style={{ ...glass.inner, color: '#122d45' }}
                  aria-label="Tip message"
                />
                <p
                  className="text-xs text-right tabular-nums mt-1"
                  style={{ color: messageTooLong ? '#f05c6b' : '#9aabb8' }}
                >
                  {messageBytes}/{MAX_MESSAGE_BYTES}
                </p>
              </div>

              {!TIPJAR_ADDRESS ? (
                <p className="text-sm text-center" style={{ color: '#f05c6b' }}>
                  The tip jar contract is not configured.
                </p>
              ) : !isConnected ? (
                <div className="w-full flex justify-center">
                  <ConnectKitButton label="Connect wallet to send a tip" />
                </div>
              ) : isWrongChain ? (
                <button
                  onClick={() => switchChain({ chainId: TARGET_CHAIN_ID })}
                  disabled={isSwitching}
                  className="w-full rounded-xl py-3 text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-50"
                  style={{ background: '#f05c6b', color: 'white' }}
                >
                  {isSwitching ? 'Switching...' : 'Switch to Arc Testnet'}
                </button>
              ) : needsApproval ? (
                <>
                  <button
                    onClick={handleApprove}
                    disabled={!canSubmit}
                    className="w-full rounded-xl py-3 text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-50"
                    style={{ background: '#122d45', color: 'white' }}
                  >
                    {approve.isPending
                      ? 'Confirm in your wallet...'
                      : isApproving
                        ? 'Confirming...'
                        : `Step 1 of 2: Allow $${amount} USDC`}
                  </button>
                  <p className="text-xs text-center mt-2 text-pretty" style={{ color: '#5a6a7a' }}>
                    Your wallet asks you to allow this exact amount first, then you send the tip.
                  </p>
                </>
              ) : (
                <button
                  onClick={handleTip}
                  disabled={!canSubmit}
                  className="w-full rounded-xl py-3 text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: '#122d45', color: 'white' }}
                >
                  {tip.isPending ? (
                    'Confirm in your wallet...'
                  ) : isTipping ? (
                    'Confirming...'
                  ) : (
                    <>
                      <Heart size={15} />
                      {isValidAmount ? `Send $${amount} USDC` : 'Choose an amount'}
                    </>
                  )}
                </button>
              )}

              {connectedOnTarget && insufficient && (
                <p className="text-xs mt-2 text-center" style={{ color: '#f05c6b' }}>
                  Not enough USDC. Your balance is ${balanceFormatted ?? '0.00'}.
                </p>
              )}
              {connectedOnTarget && messageTooLong && (
                <p className="text-xs mt-2 text-center" style={{ color: '#f05c6b' }}>
                  Message is too long. Keep it under {MAX_MESSAGE_BYTES} bytes.
                </p>
              )}
              {isWrongChain && (
                <p className="text-xs mt-2 text-center" style={{ color: '#f05c6b' }}>
                  Please switch to Arc Testnet (Chain ID: {TARGET_CHAIN_ID})
                </p>
              )}
            </>
          )}
        </div>

        <RecentTips refreshKey={tip.data} />

        <p className="text-center text-xs mt-4" style={{ color: '#9aabb8' }}>
          This app runs on Arc Testnet. Tips use test USDC, which has no real value.
        </p>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=DM+Sans:wght@400;500;600&display=swap');
      `}</style>
    </div>
  )
}

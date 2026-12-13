import { Link } from 'react-router';
import { useWallet } from '../wallet/WalletContext';
import { formatPrice } from '../lib/format';
import { Wallet } from 'lucide-react';
import { AnimatedNumber } from './ui/AnimatedNumber';

/** Home-screen wallet summary with a shortcut to add money. */
export function WalletCard() {
  const { balance } = useWallet();
  return (
    <section aria-label="Wallet" className="flex items-center gap-4 rounded-[20px] bg-ink px-5 py-4 text-paper shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper/10">
        <Wallet aria-hidden className="h-5 w-5" />
      </span>
      <div className="flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-paper/60">Wallet</p>
        <p className="text-2xl font-extrabold">{balance === null ? '…' : <AnimatedNumber value={balance} format={formatPrice} />}</p>
      </div>
      <Link to="/wallet" className="btn-accent !px-4 !py-2 text-xs active:scale-95">
        Add money
      </Link>
    </section>
  );
}

import { Link } from 'react-router';
import { useWallet } from '../wallet/WalletContext';
import { formatPrice } from '../lib/format';

/** Home-screen wallet summary with a shortcut to add money. */
export function WalletCard() {
  const { balance } = useWallet();
  return (
    <section aria-label="Wallet" className="flex items-center gap-4 rounded-3xl bg-ink px-5 py-4 text-paper">
      <span aria-hidden className="text-2xl">💳</span>
      <div className="flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-paper/60">Wallet</p>
        <p className="text-2xl font-extrabold">{balance === null ? '…' : formatPrice(balance)}</p>
      </div>
      <Link to="/wallet" className="btn-accent !px-4 !py-2 text-xs">
        Add money
      </Link>
    </section>
  );
}

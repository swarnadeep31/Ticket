import { Drama, Laugh, Mic, Music, Tent, Ticket, Trophy, type LucideProps } from 'lucide-react';
import type { Category } from '../../api/types';

const ICONS: Record<Category, React.ComponentType<LucideProps>> = {
  concert: Music,
  conference: Mic,
  sports: Trophy,
  theatre: Drama,
  comedy: Laugh,
  festival: Tent,
  other: Ticket,
};

export function CategoryIcon({ category, ...props }: { category: Category } & LucideProps) {
  const Icon = ICONS[category];
  return <Icon aria-hidden strokeWidth={2} {...props} />;
}

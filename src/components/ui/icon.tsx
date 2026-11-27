import {
  Activity, AlignCenter, Anchor, Baby, Clock, CreditCard, Gem, HeartHandshake,
  ShieldCheck, ShieldPlus, Sparkles, Stethoscope, Sun, type LucideProps,
} from "lucide-react";

const map = {
  activity: Activity,
  "align-center": AlignCenter,
  anchor: Anchor,
  baby: Baby,
  clock: Clock,
  "credit-card": CreditCard,
  gem: Gem,
  "heart-handshake": HeartHandshake,
  "shield-check": ShieldCheck,
  "shield-plus": ShieldPlus,
  sparkles: Sparkles,
  stethoscope: Stethoscope,
  sun: Sun,
} as const;

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = map[name as keyof typeof map] ?? Sparkles;
  return <C aria-hidden="true" strokeWidth={1.75} {...props} />;
}

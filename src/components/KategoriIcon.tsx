import {
  Hotel, ShoppingBag, Landmark, GraduationCap, Factory, ClipboardList, Truck, Headset,
  Megaphone, Sprout, HeartPulse, Cpu, HardHat, Briefcase, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  hotel: Hotel,
  "shopping-bag": ShoppingBag,
  landmark: Landmark,
  "graduation-cap": GraduationCap,
  factory: Factory,
  "clipboard-list": ClipboardList,
  truck: Truck,
  headset: Headset,
  megaphone: Megaphone,
  sprout: Sprout,
  "heart-pulse": HeartPulse,
  cpu: Cpu,
  "hard-hat": HardHat,
};

export default function KategoriIcon({ icon, size = 18, className }: { icon: string; size?: number; className?: string }) {
  const Icon = ICONS[icon] ?? Briefcase;
  return <Icon size={size} className={className} />;
}

import {
  Baby, BookOpen, Briefcase, Car, Clapperboard, Coffee, CreditCard, Dumbbell, Ellipsis, Fuel, Gamepad2, Gift, HeartPulse,
  House, Laptop, PawPrint, PiggyBank, Plane, Receipt, Repeat, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Sparkles, Store,
  TrendingUp, Undo2, Users, Utensils, Wrench, Zap, type LucideIcon,
} from 'lucide-react'

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils, coffee: Coffee, basket: ShoppingBasket, bag: ShoppingBag, shirt: Shirt, car: Car, fuel: Fuel, plane: Plane,
  home: House, zap: Zap, phone: Smartphone, film: Clapperboard, game: Gamepad2, repeat: Repeat, heart: HeartPulse, gym: Dumbbell,
  book: BookOpen, users: Users, baby: Baby, pet: PawPrint, gift: Gift, card: CreditCard, receipt: Receipt, wrench: Wrench,
  briefcase: Briefcase, laptop: Laptop, store: Store, sparkles: Sparkles, trending: TrendingUp, piggy: PiggyBank, undo: Undo2,
  dots: Ellipsis,
}

export function CategoryIcon({ icon, size = 18 }: { icon: string; size?: number }) {
  const I = CATEGORY_ICONS[icon] ?? Ellipsis
  return <I size={size} strokeWidth={1.8} aria-hidden />
}

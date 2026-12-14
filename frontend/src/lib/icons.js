import {
  AppWindow, ArrowUpDown, BellRing, Building2, Car, ChefHat, Check, Droplets, Dumbbell, Flame, FlameKindling,
  LockKeyhole, Mountain, Sailboat, ShieldCheck, Snowflake, Sun, Trees, Video, Waves, Wifi,
} from 'lucide-react'

/** Maps the `features.icon` column (Lucide names) to components — explicit to keep the bundle small. */
const ICONS = {
  waves: Waves, trees: Trees, sun: Sun, sailboat: Sailboat, mountain: Mountain, 'building-2': Building2,
  'arrow-up-down': ArrowUpDown, 'bell-ring': BellRing, car: Car, dumbbell: Dumbbell, 'shield-check': ShieldCheck,
  video: Video, 'lock-keyhole': LockKeyhole, snowflake: Snowflake, flame: Flame, 'chef-hat': ChefHat, wifi: Wifi,
  'flame-kindling': FlameKindling, droplets: Droplets, 'app-window': AppWindow,
}

export const featureIcon = (name) => ICONS[name] ?? Check

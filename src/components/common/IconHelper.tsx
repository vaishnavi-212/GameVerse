import React from 'react';
import {
  Activity, Award, Binary, Brain, CircleDot, Crown, Dice5, Disc, Gamepad2, Grid3X3, Hammer,
  Hand, Hash, HelpCircle, Keyboard, Layers, Shield, Sparkles, Target, TrendingUp, Type, Users, Zap,
  type LucideIcon,
} from 'lucide-react';

interface IconHelperProps {
  name: string;
  className?: string;
  size?: number;
}

// Explicit map (instead of `import * as Icons`) so only the icons in use are bundled.
// Add an entry here when a game in gamesList.ts uses a new icon name.
const ICONS: Record<string, LucideIcon> = {
  Activity, Award, Binary, Brain, CircleDot, Crown, Dice5, Disc, Gamepad2, Grid3X3, Hammer,
  Hand, Hash, HelpCircle, Keyboard, Layers, Shield, Sparkles, Target, TrendingUp, Type, Users, Zap,
};

export const IconHelper: React.FC<IconHelperProps> = ({ name, className = 'w-5 h-5', size }) => {
  const IconComponent = ICONS[name] || Gamepad2;
  return <IconComponent className={className} size={size} />;
};

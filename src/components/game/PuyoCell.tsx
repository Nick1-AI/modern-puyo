'use client';

import { motion } from 'framer-motion';
import { PuyoColor } from '@/lib/game-logic';

interface PuyoCellProps {
  color: PuyoColor;
  isGhost?: boolean;
}

const colorMap = {
  red: 'from-red-400 to-red-600 shadow-red-500/50',
  blue: 'from-blue-400 to-blue-600 shadow-blue-500/50',
  green: 'from-green-400 to-green-600 shadow-green-500/50',
  yellow: 'from-yellow-300 to-yellow-500 shadow-yellow-400/50',
  purple: 'from-purple-400 to-purple-600 shadow-purple-500/50',
};

export default function PuyoCell({ color, isGhost }: PuyoCellProps) {
  if (!color) return <div className="w-full h-full" />;

  return (
    <motion.div
      layout
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: isGhost ? 0.3 : 1 }}
      exit={{ scale: 1.5, opacity: 0 }}
      transition={{ type: 'spring', damping: 15, stiffness: 300 }}
      className={`w-full h-full rounded-full bg-gradient-to-br ${colorMap[color]} shadow-lg flex items-center justify-center relative overflow-hidden`}
    >
      <div className="absolute top-1 left-1 w-1/3 h-1/3 bg-white/30 rounded-full blur-[1px]" />
      <div className="w-3/4 h-3/4 rounded-full border border-white/20 flex items-center justify-center">
        <div className="w-1/2 h-1/2 rounded-full bg-white/10 blur-[2px]" />
      </div>
      {!isGhost && (
        <div
          className="absolute inset-0 rounded-full blur-md opacity-40 bg-current transition-opacity duration-500"
          style={{ backgroundColor: color }}
        />
      )}
    </motion.div>
  );
}

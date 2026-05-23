'use client';

import { motion } from 'framer-motion';

interface ParticleEffectProps {
  x: number;
  y: number;
  color: string;
}

const colorMap: Record<string, string> = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  yellow: 'bg-yellow-400',
  purple: 'bg-purple-500',
};

export default function ParticleEffect({ color }: ParticleEffectProps) {
  const particles = Array.from({ length: 8 });

  return (
    <div className="absolute inset-0 pointer-events-none z-20">
      {particles.map((_, i) => (
        <motion.div
          key={i}
          initial={{ x: 25, y: 25, scale: 1, opacity: 1 }}
          animate={{
            x: 25 + Math.cos((i * 45 * Math.PI) / 180) * 60,
            y: 25 + Math.sin((i * 45 * Math.PI) / 180) * 60,
            scale: 0,
            opacity: 0,
          }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className={`absolute w-3 h-3 rounded-full ${colorMap[color]} blur-[1px] shadow-lg`}
        />
      ))}
    </div>
  );
}

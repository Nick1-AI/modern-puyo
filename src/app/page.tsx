import GameBoard from '@/components/game/GameBoard';

export const metadata = {
  title: 'Modern Puyo | Advanced UI/UX Puzzle Game',
  description: 'Experience the classic Puyo Puyo game with a modern, high-performance interface and stunning visual effects.',
};

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute top-[20%] -right-[10%] w-[30%] h-[30%] bg-purple-600/10 rounded-full blur-[120px]" />
        <div className="absolute -bottom-[10%] left-[20%] w-[50%] h-[50%] bg-indigo-600/5 rounded-full blur-[120px]" />
      </div>

      <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20 text-center pointer-events-none">
        <h1 className="text-2xl font-black tracking-tighter text-white/20 uppercase">
          Modern Puyo
        </h1>
      </div>

      <GameBoard />

      <div className="absolute bottom-4 w-full text-center pointer-events-none">
        <p className="text-[10px] font-bold text-white/10 uppercase tracking-[0.5em]">
          Powered by Next.js
        </p>
      </div>
    </main>
  );
}

import React from 'react';
import { Brain, Clock3, Target, Utensils, WalletCards } from 'lucide-react';
import AppShell from '../component/layout/AppShell.jsx';

const featureBlocks = [
  {
    icon: Target,
    eyebrow: '01',
    title: 'The Problem',
    detail: 'Students make food decisions under budget, time, and lecture pressure.',
    accent: 'text-rose-500',
  },
  {
    icon: Brain,
    eyebrow: '02',
    title: 'The Idea',
    detail: 'Fork + Forecast. A campus food assistant that predicts practical picks.',
    accent: 'text-fuchsia-500',
  },
  {
    icon: WalletCards,
    eyebrow: '03',
    title: 'Smart Budgeting',
    detail: 'Price-aware recommendations that keep the whole meal realistic.',
    accent: 'text-sky-500',
  },
  {
    icon: Clock3,
    eyebrow: '04',
    title: 'Time-to-Eat',
    detail: 'Walking time, distance, and menu data made easy to compare.',
    accent: 'text-stone-700',
  },
];

const timeline = [
  'Campus dining pain points',
  'Quick decision flow',
  'AI recommendation engine',
  'Favorites and feedback loop',
];

const FramedPanel = ({ children, className = '' }) => (
  <section className={`relative border border-stone-950/80 bg-[#fffdf8]/82 shadow-[10px_10px_0_rgba(41,37,36,0.08)] backdrop-blur-sm ${className}`}>
    <span className="absolute -left-px -top-px h-4 w-4 border-l-2 border-t-2 border-stone-950" />
    <span className="absolute -right-px -top-px h-4 w-4 border-r-2 border-t-2 border-stone-950" />
    <span className="absolute -bottom-px -left-px h-4 w-4 border-b-2 border-l-2 border-stone-950" />
    <span className="absolute -bottom-px -right-px h-4 w-4 border-b-2 border-r-2 border-stone-950" />
    {children}
  </section>
);

export default function OurStory() {
  return (
    <AppShell width="content" className="pb-16">
      <div className="mx-auto max-w-5xl py-4 text-stone-950 md:py-8">
        <div className="mb-8 grid gap-3 sm:grid-cols-[1fr_auto_1.4fr] sm:items-stretch">
          <div className="flex items-center border-2 border-stone-950 bg-[#fff7df] px-5 py-4 shadow-[6px_6px_0_#1c1917]">
            <p className="font-mono text-[12px] font-black uppercase tracking-[0.34em] text-stone-950">Forkcast</p>
          </div>
          <div className="flex items-center justify-center border-2 border-stone-950 bg-orange-600 px-5 py-4 shadow-[6px_6px_0_#1c1917]">
            <p className="font-mono text-[12px] font-black uppercase tracking-[0.26em] text-white">UOA</p>
          </div>
          <div className="flex items-center justify-between gap-4 border-2 border-stone-950 bg-stone-950 px-5 py-4 shadow-[6px_6px_0_#c2410c]">
            <p className="font-mono text-[11px] font-black uppercase tracking-[0.2em] text-orange-200">Campus Food Intelligence</p>
            <p className="font-mono text-[11px] font-black text-white">2026</p>
          </div>
        </div>

        <FramedPanel className="p-6 md:p-9">
          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-end">
            <div>
              <p className="font-mono text-sm font-bold uppercase tracking-[0.28em] text-orange-700">Behind Forkcast</p>
              <h1 className="mt-5 font-display text-5xl font-black leading-[0.9] text-stone-950 md:text-7xl">
                Our
                <span className="block italic text-orange-700">Story</span>
              </h1>
            </div>

            <p className="max-w-xl font-mono text-lg leading-9 text-stone-800 md:text-xl">
              Forkcast was born at UoA to make campus food decisions faster, calmer, and more useful for real student life.
            </p>
          </div>
        </FramedPanel>

        <div className="my-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <FramedPanel className="p-6 md:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-stone-950 bg-orange-50 text-orange-700">
                <Utensils size={22} />
              </div>
              <div>
                <p className="font-mono text-2xl font-bold leading-tight text-stone-950">Decisions Made Lighter.</p>
                <p className="mt-4 font-mono text-base leading-8 text-stone-700">
                  Designed for fixed budgets, short breaks, reliable menu data, and the tiny window between lectures.
                </p>
              </div>
            </div>
          </FramedPanel>

          <FramedPanel className="p-6 md:p-8">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.28em] text-stone-500">Design Path</p>
            <div className="mt-5 grid gap-3">
              {timeline.map((item, index) => (
                <div key={item} className="flex items-center gap-3 font-mono text-sm font-semibold text-stone-800">
                  <span className="flex h-7 w-7 items-center justify-center border border-stone-950 bg-white text-[11px]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </FramedPanel>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {featureBlocks.map((block) => {
            const Icon = block.icon;

            return (
              <FramedPanel key={block.title} className="min-h-44 p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[14px_14px_0_rgba(41,37,36,0.1)]">
                <div className="mb-7 flex items-center justify-between">
                  <p className="font-mono text-xs font-bold tracking-[0.24em] text-stone-400">{block.eyebrow}</p>
                  <Icon size={24} className={block.accent} strokeWidth={2.2} />
                </div>
                <h2 className="font-mono text-2xl font-bold leading-tight text-stone-950">{block.title}</h2>
                <p className="mt-4 max-w-sm font-mono text-sm leading-7 text-stone-700">{block.detail}</p>
              </FramedPanel>
            );
          })}
        </div>

        <footer className="mx-auto mt-12 max-w-4xl border-2 border-stone-950 bg-[#fff7df] p-4 text-center shadow-[6px_6px_0_#1c1917]">
          <p className="inline-flex bg-orange-600 px-3 py-1 font-mono text-[10px] font-black uppercase tracking-[0.26em] text-white">The Creators</p>
          <p className="mt-3 font-mono text-sm font-black leading-7 text-stone-950 md:text-base">
              Alan Ho <span className="text-orange-700">/</span> Yuxin Wu <span className="text-orange-700">/</span> Jiayi He <span className="text-orange-700">/</span> Zhenyu Luo <span className="text-orange-700">/</span> Runyu Han <span className="text-orange-700">/</span> Kehan Li
          </p>
        </footer>
      </div>
    </AppShell>
  );
}

import React from 'react';
import { Brain, Sparkles, Target, Users, Utensils, Wallet } from 'lucide-react';
import AppShell from '../component/layout/AppShell.jsx';
import PageHeader from '../component/layout/PageHeader.jsx';

const storyCards = [
  {
    icon: Target,
    title: 'The Problem',
    text: 'UoA students often struggle to choose meals during short breaks while balancing budget, taste, and the ticking clock between lectures. ',
  },
  {
    icon: Brain,
    title: 'The "Forkcast" Idea',
    text: 'A play on "forecast". Weather predicts the sky, and Forkcast predicts practical meals for campus life. ',
  },
  {
    icon: Wallet,
    title: 'Smart Budgeting',
    text: 'Beyond simple lists, we suggest "package combinations" to help you maximize every dollar of your budget, even across different merchants. ',
  },
];

const processSteps = [
  { step: 'Project Planning', detail: 'Identifying UoA dining pain points and defining team roles.' },
  { step: 'Prototype Design', detail: 'Architecting the dual-path UI: AI Chat vs. Quick Decision input. ' },
  { step: 'Core Development', detail: 'Building the recommendation engine and "Time-to-Eat" sorting. ' },
  { step: 'Refinement', detail: 'Polishing user profiles, favorites, and management portal. ' },
];

const values = [
  { label: 'Time-to-Eat', detail: 'We prioritize total time, including walking and estimated queuing.' },
  { label: 'Context-Aware Picks', detail: 'Using budget and walking range to keep recommendations practical. ' },
  { label: 'Campus First', detail: 'Including hidden gems and food trucks often missed by Google Maps. ' },
];

export default function OurStory() {
  return (
    <AppShell width="content" className="story-cause-type pb-20">
      <div className="mb-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <PageHeader
          eyebrow="Behind Forkcast"
          title="Our Story"
          description="Forkcast was born at the University of Auckland. It is a predictive assistant for students who value their time as much as their taste buds."
        >
          <div className="mt-4 inline-block rounded-2xl border-l-4 border-[#f4a261] bg-orange-50/80 p-3 shadow-sm backdrop-blur-sm">
            <p className="text-xs italic leading-snug text-stone-700">
              "Forkcast" combines fork and forecast: practical food choice plus predictive intelligence for students on the go.
            </p>
          </div>
        </PageHeader>

        <div className="rounded-[2rem] border border-orange-100/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-2xl shadow-inner">🍜</div>
          <h2 className="text-xl font-black leading-tight text-stone-900">Decisions Made Lighter.</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-stone-600">
            We designed Forkcast around real student constraints: fixed budgets, short breaks, and reliable food data.
          </p>
        </div>
      </div>

          {/* Story Cards */}
          <div className="grid gap-3 md:grid-cols-3">
            {storyCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className="rounded-xl border border-orange-100/80 bg-[#fff9ed]/90 p-4 shadow-sm backdrop-blur-xl transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#f9c74f]/15 text-[#f8961e]">
                    <Icon size={18} />
                  </div>
                  <h3 className="text-md font-black text-stone-900">{card.title}</h3>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-stone-600">
                    {card.text}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Compact Process and Vision Sections */}
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {/* Design Journey */}
            <section className="rounded-2xl border border-orange-100/80 bg-[#fff9ed]/95 p-5 shadow-md backdrop-blur-xl">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f7b267] text-white shadow-sm">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-orange-600">Design Journey</p>
                  <h2 className="text-lg font-black text-stone-900">Proposal to Product</h2>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {processSteps.map((step, index) => (
                  <div
                    key={step.step}
                    className="flex items-center gap-3 rounded-xl border border-white/70 bg-white/60 px-3 py-2 shadow-sm"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[10px] font-black text-orange-700">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-xs font-black text-stone-700 leading-tight">{step.step}</p>
                      <p className="text-[10px] text-stone-500 font-medium leading-tight">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Team Vision */}
            <section className="rounded-2xl border border-orange-100/80 bg-white/80 p-5 shadow-md backdrop-blur-xl">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#ff7f51] text-white shadow-sm">
                  <Users size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#ff7f51]">Team Vision</p>
                  <h2 className="text-lg font-black text-stone-900">Our Core Values</h2>
                </div>
              </div>

              <div className="space-y-2">
                {values.map((value) => (
                  <div
                    key={value.label}
                    className="rounded-xl border border-stone-100 bg-[#fff9ed]/80 p-3"
                  >
                    <h3 className="flex items-center gap-2 text-xs font-black text-stone-900">
                      <Utensils size={14} className="text-orange-600" />
                      {value.label}
                    </h3>
                    <p className="mt-0.5 text-[10px] font-medium leading-tight text-stone-600">
                      {value.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
          
          {/* Enhanced Team Credits - Positioned to be visible above background */}
          <div className="mt-12 relative z-20 text-center">
            <div className="inline-block px-6 py-2 rounded-full bg-white/40 backdrop-blur-md border border-white/50 shadow-sm">
              <p className="text-[10px] font-bold text-stone-500 uppercase tracking-[0.2em] mb-1">The Creators</p>
              <p className="text-xs font-bold text-stone-700">
                Alan Ho • Yuxin Wu • Jiayi He • Zhenyu Luo • Runyu Han • Kehan Li 
              </p>
            </div>
          </div>
    </AppShell>
  );
}

/**
 * File responsibility: Render the assistant pending reply row.
 */
import { CheckCircle2, Circle, Loader2, Utensils } from 'lucide-react';
import { formatChatDateTime } from '../../../utils/date.js';

const AGENT_STEPS = [
  { id: 'parsing', label: 'Understanding your craving' },
  { id: 'retrieval', label: 'Checking nearby menus' },
  { id: 'generation', label: 'Ranking best matches' },
];

export default function ChatPendingReply({ pendingReply, pendingReplyLabel, pendingReplyTimestamp }) {
  const activeStepIndex = Math.max(
    0,
    AGENT_STEPS.findIndex((step) => step.id === pendingReply?.stage)
  );

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 flex gap-2 duration-300 md:gap-4">
      <div className="mt-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-orange-100 bg-white text-orange-600 shadow-sm md:h-10 md:w-10">
        <Utensils size={18} aria-hidden="true" />
      </div>
      <div className="max-w-[85%] space-y-1 md:max-w-[70%]">
        <p className="px-2 text-[10px] text-gray-500">{formatChatDateTime(pendingReplyTimestamp)}</p>
        <div
          role="status"
          aria-label={pendingReplyLabel || 'Assistant is working'}
          className="rounded-2xl rounded-tl-none border border-white/60 bg-white/85 p-3 text-sm leading-relaxed text-gray-700 shadow-sm backdrop-blur-sm md:p-4"
        >
          <div className="mb-3 flex items-center gap-2 text-orange-700">
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            <span className="font-extrabold">{pendingReplyLabel || 'Forkcast agent is working...'}</span>
          </div>

          <ol className="space-y-2" aria-label="Assistant progress">
            {AGENT_STEPS.map((step, index) => {
              const isDone = index < activeStepIndex;
              const isActive = index === activeStepIndex;
              const StepIcon = isDone ? CheckCircle2 : isActive ? Loader2 : Circle;

              return (
                <li
                  key={step.id}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                    isActive ? 'bg-orange-50 text-orange-800' : isDone ? 'text-stone-500' : 'text-stone-300'
                  }`}
                >
                  <StepIcon
                    size={15}
                    className={isActive ? 'animate-spin text-orange-500' : isDone ? 'text-emerald-500' : 'text-stone-300'}
                    aria-hidden="true"
                  />
                  <span className={`text-xs ${isActive ? 'font-extrabold' : 'font-bold'}`}>{step.label}</span>
                </li>
              );
            })}
          </ol>

          <div className="mt-3 overflow-hidden rounded-full bg-orange-100/70">
            <div
              className="h-1.5 rounded-full bg-orange-500 transition-all duration-500"
              style={{ width: `${((activeStepIndex + 1) / AGENT_STEPS.length) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

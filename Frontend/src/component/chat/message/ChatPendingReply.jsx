/**
 * File responsibility: Render the assistant pending reply row.
 */
import { Loader2 } from 'lucide-react';
import { formatChatDateTime } from '../../../utils/date.js';

export default function ChatPendingReply({ pendingReplyLabel, pendingReplyTimestamp }) {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 flex gap-2 duration-300 md:gap-4">
      <div className="mt-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-orange-100 bg-white text-sm shadow-sm md:h-10 md:w-10 md:text-lg">
        🍜
      </div>
      <div className="max-w-[85%] space-y-1 md:max-w-[70%]">
        <p className="px-2 text-[10px] text-gray-500">{formatChatDateTime(pendingReplyTimestamp)}</p>
        <div className="rounded-2xl rounded-tl-none border border-white/60 bg-white/80 p-3 text-sm leading-relaxed text-gray-700 shadow-sm backdrop-blur-sm md:p-4">
          <div className="flex items-center gap-2 text-gray-400">
            <Loader2 size={16} className="animate-spin" />
            <span>{pendingReplyLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

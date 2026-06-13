import { useState } from 'react';
import { StatusBadge } from '../components/ui/index';
import { MOCK_THREADS } from '../services/leadService';

function ThreadListItem({ thread, isActive, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`p-4 rounded-lg cursor-pointer relative overflow-hidden transition-all ${
        isActive
          ? 'bg-[rgba(192,193,255,0.08)] border border-[rgba(192,193,255,0.15)]'
          : 'hover:bg-[rgba(255,255,255,0.03)] border border-transparent hover:border-[rgba(255,255,255,0.05)]'
      }`}
    >
      {isActive && <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-r" />}
      <div className="flex justify-between items-start mb-1">
        <span className="font-semibold text-on-surface text-[15px]">{thread.companyName}</span>
        <span className={`text-[12px] ${isActive ? 'text-primary' : 'text-on-surface-variant'}`}>{thread.time}</span>
      </div>
      <h3 className={`text-[14px] mb-2 font-medium truncate ${isActive ? 'text-primary' : 'text-on-surface'}`}>
        {thread.subject}
      </h3>
      <p className="text-on-surface-variant text-[13px] line-clamp-2 opacity-80">{thread.preview}</p>
      {thread.statusLabel && (
        <div className="mt-3">
          <StatusBadge status={thread.status} label={thread.statusLabel} />
        </div>
      )}
    </div>
  );
}

function MessageBubble({ message }) {
  const isOutbound = message.direction === 'outbound';
  return (
    <div className="flex gap-4 max-w-3xl">
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 ${
          isOutbound
            ? 'bg-primary-container text-on-primary-container'
            : 'bg-surface-container-highest text-on-surface border border-[rgba(255,255,255,0.1)]'
        }`}
      >
        {isOutbound ? (
          <span className="material-symbols-outlined text-[16px]">robot_2</span>
        ) : (
          <span className="text-[12px] font-bold">{message.sender[0]}</span>
        )}
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between mb-2">
          <span className="font-semibold text-on-surface text-[15px]">{message.sender}</span>
          <span className="text-[12px] text-on-surface-variant">{message.timestamp}</span>
        </div>
        <div
          className={`p-5 rounded-2xl rounded-tl-sm text-[15px] leading-relaxed ${
            isOutbound
              ? 'bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.08)]'
              : 'bg-[rgba(192,193,255,0.05)] border border-[rgba(192,193,255,0.15)]'
          }`}
        >
          {message.body.split('\n').map((line, i) => (
            <span key={i}>
              {line}
              {i < message.body.split('\n').length - 1 && <br />}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function OutboundInboxPage() {
  const [threads] = useState(MOCK_THREADS);
  const [activeThreadId, setActiveThreadId] = useState(MOCK_THREADS[0]?.id || null);
  const [replyDraft, setReplyDraft] = useState('');

  const activeThread = threads.find((t) => t.id === activeThreadId);

  return (
    <div className="flex-1 flex h-screen overflow-hidden">
      {/* ── Left Pane: Thread List ── */}
      <div className="w-[380px] h-full border-r border-[rgba(255,255,255,0.05)] bg-[rgba(255,255,255,0.01)] flex flex-col shrink-0">
        <div className="h-20 px-6 flex items-center justify-between border-b border-[rgba(255,255,255,0.05)] shrink-0">
          <h2 className="text-[22px] font-semibold text-on-surface">Inbox</h2>
          <div className="flex gap-1">
            <button className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded-lg hover:bg-[rgba(255,255,255,0.05)]">
              <span className="material-symbols-outlined">filter_list</span>
            </button>
            <button className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded-lg hover:bg-[rgba(255,255,255,0.05)]">
              <span className="material-symbols-outlined">search</span>
            </button>
          </div>
        </div>
        <div className="overflow-y-auto flex-1 p-2 space-y-1">
          {threads.map((thread) => (
            <ThreadListItem
              key={thread.id}
              thread={thread}
              isActive={thread.id === activeThreadId}
              onClick={() => setActiveThreadId(thread.id)}
            />
          ))}
        </div>
      </div>

      {/* ── Right Pane: Thread View ── */}
      <div className="flex-1 flex flex-col h-full bg-surface relative overflow-hidden">
        {activeThread ? (
          <>
            {/* Top Bar */}
            <div className="h-20 px-8 flex items-center justify-between border-b border-[rgba(255,255,255,0.05)] shrink-0 bg-[rgba(255,255,255,0.01)] backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-on-surface border border-[rgba(255,255,255,0.1)] font-bold">
                  {activeThread.companyName[0]}
                </div>
                <div>
                  <h2 className="text-[17px] font-bold text-on-surface">{activeThread.companyName}</h2>
                  <div className="flex items-center gap-2 text-on-surface-variant text-[12px]">
                    <span>{activeThread.contactEmail}</span>
                    <span className="w-1 h-1 rounded-full bg-[rgba(255,255,255,0.2)]" />
                    <span>{activeThread.contactTitle}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <button className="px-4 py-2 rounded-lg bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.1)] border border-[rgba(255,255,255,0.1)] text-on-surface text-[12px] font-semibold uppercase tracking-wider transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">event</span>
                  Book Meeting
                </button>
                <button className="px-4 py-2 rounded-lg bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.1)] border border-[rgba(255,255,255,0.1)] text-on-surface text-[12px] transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">more_horiz</span>
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-8 py-8 space-y-8 pb-48">
              <h1 className="text-[26px] font-bold text-on-surface mb-6">{activeThread.subject}</h1>
              {activeThread.messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
            </div>

            {/* Reply Composer */}
            <div className="absolute bottom-8 left-8 right-8 z-20">
              <div className="bg-[rgba(30,41,59,0.85)] backdrop-blur-[40px] border border-[rgba(255,255,255,0.15)] rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden">
                <div className="px-4 py-3 bg-[rgba(255,255,255,0.02)] border-b border-[rgba(255,255,255,0.05)] flex items-center gap-3">
                  <span className="font-mono text-[10px] text-primary uppercase tracking-widest">Drafting Response</span>
                  <div className="h-px flex-1 bg-gradient-to-r from-[rgba(192,193,255,0.2)] to-transparent" />
                </div>
                <textarea
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  className="w-full bg-transparent border-none text-on-surface text-[15px] p-5 focus:outline-none resize-none h-28 placeholder-[rgba(255,255,255,0.2)]"
                  placeholder="Type your follow-up or press '/' for AI templates…"
                />
                <div className="px-5 py-3 flex items-center justify-between border-t border-[rgba(255,255,255,0.05)] bg-[rgba(0,0,0,0.2)]">
                  <div className="flex gap-1">
                    <button className="p-2 rounded hover:bg-[rgba(255,255,255,0.05)] text-on-surface-variant transition-colors" title="AI Assist">
                      <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                    </button>
                    <button className="p-2 rounded hover:bg-[rgba(255,255,255,0.05)] text-on-surface-variant transition-colors" title="Attach file">
                      <span className="material-symbols-outlined text-[20px]">attach_file</span>
                    </button>
                    <button className="p-2 rounded hover:bg-[rgba(255,255,255,0.05)] text-on-surface-variant transition-colors" title="Insert calendar link">
                      <span className="material-symbols-outlined text-[20px]">calendar_month</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-on-surface-variant opacity-50 hidden sm:block">
                      CMD + ENTER TO SEND
                    </span>
                    <button className="px-6 py-2 rounded-lg bg-primary hover:bg-primary-fixed text-on-primary text-[12px] font-semibold uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(192,193,255,0.3)] flex items-center gap-2">
                      Send
                      <span className="material-symbols-outlined text-[16px]">send</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-outline">
              <span className="material-symbols-outlined text-[48px] opacity-30 block mb-4">forward_to_inbox</span>
              <p className="text-sm">Select a thread to view the conversation.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

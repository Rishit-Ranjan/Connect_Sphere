/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { Bell, BookOpen, Shield, Calendar } from 'lucide-react';

export default function Sidebar({
  currentUser,
  activeTab,
  setActiveTab,
  noticeCount,
  notices = [],
  events = [],
  messagesOpen,
  onOpenMessages
}) {
  const cards = [
    {
      id: 'notices',
      label: 'Notices & Placements',
      description: 'Campus bulletins, placement drives & exam timetables',
      icon: Bell,
      badge: noticeCount
    },
    {
      id: 'resources',
      label: 'Resource Library',
      description: 'Study materials, notes & uploads',
      icon: BookOpen,
      badge: 0
    },
  ];

  // Admin exclusive dashboard
  if (currentUser.role === 'admin') {
    cards.push({
      id: 'admin',
      label: 'Admin Terminal',
      description: 'Manage users, posts & notices',
      icon: Shield,
      badge: 0
    });
  }

  const upcomingNotices = notices.slice(0, 3);
  const importantNotices = notices.filter((notice) => notice.isUrgent).slice(0, 3);
  const upcomingEvents = events.filter((event) => new Date(event.startAt) >= new Date()).slice(0, 3);

  return (
    <aside
      className="hidden md:block md:w-[20%] bg-[#171633] md:h-full font-sans z-30 shrink-0 select-none overflow-y-auto p-3.5 space-y-3 text-white"
      id="sidebar-container"
    >
      {/* Navigation Cards */}
      {cards.map((item) => {
        const IconComponent = item.icon;
        const isActive = item.id === 'messages' ? messagesOpen : activeTab === item.id;
        const handleClick = item.id === 'messages' ? onOpenMessages : () => setActiveTab(item.id);

        return (
          <button
            key={item.id}
            onClick={handleClick}
            className={`w-full text-left bg-[#241b4d] border border-white/10 rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.16)] transition-all cursor-pointer group hover:shadow-md hover:bg-[#2b2258] ${
              isActive
                ? 'ring-2 ring-[#8175f0] bg-[#5b4be7] border-[#8175f0]'
                : ''
            }`}
            title={item.label}
            id={`sidebar-tab-${item.id}`}
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#5b4be7] text-white'
                    : 'bg-white/10 text-[#d8d3ff] group-hover:bg-white/15'
                }`}
              >
                <IconComponent size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <span
                  className={`block text-sm font-bold tracking-tight leading-snug ${
                    isActive ? 'text-white' : 'text-white'
                  }`}
                >
                  {item.label}
                </span>
                <p className="text-xs text-[#c4bee3] leading-relaxed mt-0.5">
                  {item.description}
                </p>
                {item.badge > 0 && (
                  <span className="inline-block mt-2 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 text-white border border-white/15 leading-none">
                    {item.badge} NEW
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}

      {/* Recent / Upcoming Notices Section */}
      <div className="bg-[#241b4d] border border-white/10 rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.16)]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-bold text-white text-sm tracking-tight">
            Upcoming Notices & Placements
          </h3>
        </div>

        {upcomingNotices.length > 0 ? (
          <div className="space-y-2.5">
            {upcomingNotices.map((notice) => (
              <button
                key={notice.id}
                type="button"
                onClick={() => setActiveTab('notices')}
                className="w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Calendar size={14} className="text-[#d8d3ff] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white leading-snug line-clamp-2">
                    {notice.title}
                  </p>
                  <p className="text-[11px] text-[#c4bee3] mt-0.5 truncate">
                    {notice.category || 'General'}
                    {notice.createdAt
                      ? ` • ${new Date(notice.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}`
                      : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#c4bee3] py-3 text-center bg-white/5 rounded-xl">
            No upcoming notices yet.
          </p>
        )}
      </div>

      <div className="bg-[#241b4d] border border-amber-300/20 rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.16)]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-bold text-white text-sm tracking-tight">Important Notices</h3>
          <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">Priority</span>
        </div>
        {importantNotices.length > 0 ? (
          <div className="space-y-2">
            {importantNotices.map((notice) => (
              <button
                key={notice.id}
                type="button"
                onClick={() => setActiveTab('notices')}
                className="w-full rounded-xl border border-amber-200/10 bg-amber-300/5 p-2.5 text-left transition-colors hover:bg-amber-300/10"
              >
                <p className="line-clamp-2 text-xs font-semibold leading-snug text-white">{notice.title}</p>
                <p className="mt-1 text-[11px] text-amber-100/70">{notice.category || 'General'}</p>
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-[#c4bee3]">No important notices right now.</p>
        )}
        <button type="button" onClick={() => setActiveTab('notices')} className="mt-3 text-[11px] font-bold text-[#d8d3ff] hover:text-white">View all notices →</button>
      </div>

      <div className="bg-[#241b4d] border border-white/10 rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.16)]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-bold text-white text-sm tracking-tight">Upcoming Events</h3>
          <Calendar size={14} className="text-[#d8d3ff]" />
        </div>
        {upcomingEvents.length > 0 ? (
          <div className="space-y-2">
            {upcomingEvents.map((event) => (
              <div key={event.id} className="rounded-xl bg-white/5 p-2.5">
                <p className="text-xs font-semibold text-white line-clamp-2">{event.title}</p>
                <p className="text-[11px] text-[#c4bee3] mt-1">
                  {new Date(event.startAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  {event.location ? ` · ${event.location}` : ''}
                </p>
              </div>
            ))}
          </div>
        ) : <p className="text-xs text-[#c4bee3] py-3 text-center bg-white/5 rounded-xl">No upcoming events yet.</p>}
      </div>
    </aside>
  );
}

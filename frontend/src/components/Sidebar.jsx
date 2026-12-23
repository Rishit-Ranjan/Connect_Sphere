/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { Bell, BookOpen, MessageSquare, Shield, Hash, Calendar } from 'lucide-react';

export default function Sidebar({
  currentUser,
  activeTab,
  setActiveTab,
  noticeCount,
  notices = [],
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
    {
      id: 'rooms',
      label: 'Campus Rooms',
      description: 'Join group rooms & direct conversations',
      icon: Hash,
      badge: 0
    },
    {
      id: 'messages',
      label: 'Messages',
      description: 'Private campus conversations',
      icon: MessageSquare,
      badge: 0
    }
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

  return (
    <aside
      className="w-full md:w-64 lg:w-72 xl:w-[300px] bg-slate-50 md:h-full font-sans z-30 shrink-0 select-none overflow-y-auto p-4 space-y-3"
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
            className={`w-full text-left bg-white border rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer group hover:shadow-md ${
              isActive
                ? 'border-indigo-300 ring-2 ring-indigo-100'
                : 'border-slate-200/80 hover:border-slate-300'
            }`}
            title={item.label}
            id={`sidebar-tab-${item.id}`}
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'bg-indigo-50/70 text-indigo-600 group-hover:bg-indigo-100/80'
                }`}
              >
                <IconComponent size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <span
                  className={`block text-sm font-bold tracking-tight leading-snug ${
                    isActive ? 'text-indigo-700' : 'text-slate-900'
                  }`}
                >
                  {item.label}
                </span>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                  {item.description}
                </p>
                {item.badge > 0 && (
                  <span className="inline-block mt-2 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 leading-none">
                    {item.badge} NEW
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}

      {/* Recent / Upcoming Notices Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-bold text-slate-900 text-sm tracking-tight">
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
                className="w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/70 hover:bg-indigo-50/50 border border-slate-100 hover:border-indigo-100 transition-colors cursor-pointer"
              >
                <Calendar size={14} className="text-indigo-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 leading-snug line-clamp-2">
                    {notice.title}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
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
          <p className="text-xs text-slate-400 py-3 text-center border border-dashed border-slate-200 rounded-xl">
            No upcoming notices yet.
          </p>
        )}
      </div>
    </aside>
  );
}

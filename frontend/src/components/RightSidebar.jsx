/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { UserPlus, XCircle, Bell, GraduationCap, BookOpen, FileText, Plus, Check, CalendarClock } from 'lucide-react';

export default function RightSidebar({
  currentUser,
  users,
  relationshipError,
  onConnect,
  onFollow,
  urgentNotices,
  notices = [],
  onStartDirectMessage,
  setActiveTab
}) {
  // Helper function to compare two user objects based on various unique identifiers
  const isSameUser = (userA, userB) => {
    if (!userA || !userB) return false;

    return (
      userA.id === userB.id ||
      userA._id === userB._id || // In case one uses _id and other id
      userA.handle?.toLowerCase() === userB.handle?.toLowerCase() ||
      userA.email?.toLowerCase() === userB.email?.toLowerCase()
    );
  };

  // Find candidates for the "Discover People" section (excluding current user and already connected ones)
  const connectCandidates = users
    .filter((u) => !isSameUser(u, currentUser) && !u.connected)
    .slice(0, 3);

  // Online active users list
  const onlineUsers = users.filter((u) => !isSameUser(u, currentUser));

  const quickLinks = [
    { id: 'placement-portal', tab: 'notices', label: 'Placement Portal', icon: GraduationCap },
    { id: 'resume-templates', tab: 'resources', label: 'Resume Templates', icon: FileText },
    { id: 'interview-prep', tab: 'resources', label: 'Interview Prep Materials', icon: BookOpen }
  ];

  return (
    <aside className="w-full bg-slate-50 p-4 space-y-4 overflow-y-auto h-full font-sans z-10">
      {/* Curated Campus Notices Carousel/Banner */}
      {urgentNotices.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
          <div className="absolute top-[-20%] right-[-10%] w-24 h-24 bg-amber-100 rounded-full opacity-50 blur-xl" />

          <div className="flex items-center gap-2 text-amber-900 font-bold text-xs tracking-tight mb-3">
            <Bell size={13} className="text-amber-700 animate-bounce" />
            <span>CRITICAL ALERT</span>
          </div>

          <div className="space-y-3 relative z-10">
            {urgentNotices.slice(0, 2).map((notice) => (
              <div key={notice.id} className="border-b border-amber-200/50 last:border-0 pb-2.5 last:pb-0">
                <h4
                  onClick={() => setActiveTab?.('notices')}
                  className="text-xs font-bold text-slate-900 leading-tight mb-1 hover:underline cursor-pointer"
                >
                  {notice.title}
                </h4>
                <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                  {notice.content}
                </p>
                <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-400 font-mono">
                  <span>{notice.authorName}</span>
                  <span>Urgent</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Discover People */}
      <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-slate-500 text-xs uppercase tracking-wider">
            Discover People
          </h3>
          <span className="text-[10px] font-mono text-slate-400 font-medium">
            {connectCandidates.length}
          </span>
        </div>

        {relationshipError && (
          <p role="alert" className="mb-3 text-[11px] font-medium text-rose-600">
            {relationshipError}
          </p>
        )}

        {connectCandidates.length > 0 ? (
          <div className="space-y-4">
            {connectCandidates.map((user) => (
              <div
                key={user.id}
                className="space-y-2.5 pb-4 border-b border-slate-100 last:border-0 last:pb-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={user.avatarUrl || null}
                      alt={user.name || 'User Avatar'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 truncate leading-snug">
                        {user.name}
                      </h4>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {user.department || (user.role === 'admin' ? 'Administrator' : 'Student')}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onConnect(user.id)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-center justify-center cursor-pointer shrink-0"
                    title="Connect"
                  >
                    <UserPlus size={14} />
                  </button>
                </div>

                <button
                  onClick={() => onFollow(user.id)}
                  className={`w-full py-2 px-3 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    user.following
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100/70'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                  }`}
                  title={user.following ? 'Unfollow' : 'Follow'}
                >
                  {user.following ? <Check size={13} /> : <Plus size={13} />}
                  <span>{user.following ? 'Following' : 'Follow'}</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-5 px-3 bg-slate-50 rounded-xl space-y-2.5">
            <XCircle size={20} className="mx-auto text-slate-300" />
            <p className="text-xs text-slate-500 font-medium">You&apos;re all caught up on suggestions.</p>
            <button
              type="button"
              onClick={() => setActiveTab?.('network')}
              className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Explore My Network
            </button>
          </div>
        )}
      </div>

      {/* Campus Placement Quick Links */}
      <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
        <h3 className="font-display font-bold text-slate-500 text-xs uppercase tracking-wider mb-3.5">
          Campus Placement Quick Links
        </h3>
        <div className="space-y-1">
          {quickLinks.map((link) => {
            const IconComponent = link.icon;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => setActiveTab?.(link.tab)}
                className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left text-xs font-medium text-slate-700 hover:bg-indigo-50/60 hover:text-indigo-700 transition-colors cursor-pointer"
              >
                <IconComponent size={16} className="text-indigo-600 shrink-0" />
                <span className="truncate">{link.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Upcoming Deadlines Widget */}
      <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="font-display font-bold text-slate-500 text-xs uppercase tracking-wider flex items-center gap-1.5">
            <CalendarClock size={13} className="text-indigo-600" />
            Upcoming
          </h3>
          <button
            type="button"
            onClick={() => setActiveTab?.('notices')}
            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
          >
            View all
          </button>
        </div>

        {notices.length > 0 ? (
          <div className="space-y-2">
            {notices.slice(0, 3).map((notice) => (
              <button
                key={notice.id}
                type="button"
                onClick={() => setActiveTab?.('notices')}
                className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50/60 transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900 line-clamp-1">{notice.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {notice.category || 'General'}
                  {notice.createdAt
                    ? ` • ${new Date(notice.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}`
                    : ''}
                </p>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-3 bg-slate-50 rounded-xl">
            No upcoming deadlines yet.
          </p>
        )}
      </div>

      {/* Online Contacts */}
      <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-slate-500 text-xs uppercase tracking-wider">
            Online Contacts
          </h3>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-[10px] font-mono text-emerald-600 font-bold">LIVE</span>
          </div>
        </div>

        {onlineUsers.length > 0 ? (
          <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
            {onlineUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between gap-2 group cursor-pointer p-1.5 rounded-xl hover:bg-slate-50 transition-colors"
                onClick={() => onStartDirectMessage(user)}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={user.avatarUrl || null}
                    alt={user.name || 'User Avatar'}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 truncate leading-snug group-hover:text-indigo-700">
                      {user.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">@{user.handle}</p>
                  </div>
                </div>

                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 mr-1" />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-4 bg-slate-50 rounded-xl">
            No connections online right now.
          </p>
        )}
      </div>
    </aside>
  );
}

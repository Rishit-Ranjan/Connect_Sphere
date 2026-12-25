/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useMemo, useState } from 'react';
import {
  Shield,
  Users,
  FileText,
  AlertTriangle,
  Briefcase,
  Trash2,
  Activity,
  Megaphone,
  Eye,
  Send,
  Search
} from 'lucide-react';

export default function AdminDashboard({
  currentUser,
  users = [],
  posts = [],
  notices = [],
  resources = [],
  onRemoveUser,
  onUpdateUserRole,
  onDeletePost,
  onAddNotice,
  onViewProfile
  , events = [], onUpdateEvent, onDeleteEvent
}) {
  const [activeTable, setActiveTable] = useState('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [eventStatusFilter, setEventStatusFilter] = useState('pending');

  // Broadcast composer state
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastContent, setBroadcastContent] = useState('');
  const [broadcastCategory, setBroadcastCategory] = useState('Placements');
  const [broadcastUrgent, setBroadcastUrgent] = useState(true);
  const [broadcastStatus, setBroadcastStatus] = useState('');

  // KPI calculations from real records
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const activePostsToday = posts.filter(
    (p) => p.createdAt && new Date(p.createdAt) >= startOfToday
  ).length;
  const activePlacementDrives = notices.filter(
    (n) => (n.category || '').toLowerCase() === 'placements'
  ).length;
  const reportedItemsCount = 0;

  const departments = useMemo(() => {
    const set = new Set();
    users.forEach((u) => {
      if (u.department?.trim()) set.add(u.department.trim());
    });
    return ['All', ...Array.from(set)];
  }, [users]);

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (u.name || '').toLowerCase().includes(q) ||
      (u.handle || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q);
    const matchesRole = roleFilter === 'All' || u.role === roleFilter;
    const matchesDepartment =
      departmentFilter === 'All' || (u.department || '').trim() === departmentFilter;
    return matchesSearch && matchesRole && matchesDepartment;
  });

  const filteredPosts = posts.filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (p.text || '').toLowerCase().includes(q) ||
      (p.author?.name || '').toLowerCase().includes(q) ||
      (p.author?.handle || '').toLowerCase().includes(q);
    const matchesRole = roleFilter === 'All' || p.author?.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  // Live audit trail derived from real records (newest first)
  const auditLogs = [
    ...posts.map((post) => ({
      id: `post-${post.id}`,
      action: 'POST PUBLISHED',
      details: `${(post.text || '').slice(0, 70)}${(post.text || '').length > 70 ? '...' : ''}`,
      user: post.author?.name || '—',
      createdAt: post.createdAt ? new Date(post.createdAt).getTime() : 0
    })),
    ...notices.map((notice) => ({
      id: `notice-${notice.id}`,
      action: 'NOTICE BROADCAST',
      details: notice.title || '—',
      user: notice.authorName || '—',
      createdAt: notice.createdAt ? new Date(notice.createdAt).getTime() : 0
    })),
    ...resources.map((resource) => ({
      id: `resource-${resource.id}`,
      action: 'RESOURCE UPLOADED',
      details: resource.title || '—',
      user: resource.uploadedBy || '—',
      createdAt: resource.createdAt ? new Date(resource.createdAt).getTime() : 0
    }))
  ]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 10)
    .map((log) => ({
      ...log,
      time: log.createdAt
        ? new Date(log.createdAt).toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })
        : '—'
    }));

  const handleBroadcastSubmit = async (e) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastContent.trim()) return;
    setBroadcastStatus('Sending...');
    try {
      await onAddNotice?.({
        title: broadcastTitle.trim(),
        content: broadcastContent.trim(),
        category: broadcastCategory,
        isUrgent: broadcastUrgent
      });
      setBroadcastTitle('');
      setBroadcastContent('');
      setBroadcastStatus('Announcement published to all participants.');
    } catch {
      setBroadcastStatus('Failed to publish announcement.');
    }
  };

  return (
    <div className="flex-1 p-4 sm:p-6 space-y-6 max-w-5xl mx-auto font-sans">
      {/* Distinct Moderation Mode Header */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md border border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold tracking-wider uppercase">
            <Shield size={11} />
            Moderation Mode
          </div>
          <h1 className="font-display font-bold text-2xl tracking-tight">
            Admin Moderation Dashboard
          </h1>
          <p className="text-slate-300 text-xs">
            Monitor campus activity, manage users and posts, and broadcast urgent announcements.
          </p>
        </div>
        <div className="text-left sm:text-right text-[11px] font-mono text-slate-400 shrink-0">
          <span className="block text-white font-semibold">{currentUser?.name}</span>
          <span>@{currentUser?.handle}</span>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Users</span>
            <Users size={16} className="text-indigo-600" />
          </div>
          <span className="block text-2xl font-extrabold text-slate-900">{users.length}</span>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Active Posts Today</span>
            <FileText size={16} className="text-blue-600" />
          </div>
          <span className="block text-2xl font-extrabold text-slate-900">{activePostsToday}</span>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Reported Items</span>
            <AlertTriangle size={16} className="text-amber-600" />
          </div>
          <span className="block text-2xl font-extrabold text-slate-900">{reportedItemsCount}</span>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Active Placement Drives</span>
            <Briefcase size={16} className="text-emerald-600" />
          </div>
          <span className="block text-2xl font-extrabold text-slate-900">{activePlacementDrives}</span>
        </div>
      </div>

      {/* Broadcast Composer */}
      <form
        onSubmit={handleBroadcastSubmit}
        className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] border-l-4 border-l-amber-500 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
            <Megaphone size={16} className="text-amber-600" />
            Broadcast Composer
          </h2>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={broadcastUrgent}
              onChange={(e) => setBroadcastUrgent(e.target.checked)}
              className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            Pin as Urgent Banner
          </label>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={broadcastTitle}
            onChange={(e) => setBroadcastTitle(e.target.value)}
            placeholder="Announcement title..."
            className="sm:col-span-2 text-xs px-3.5 py-2 bg-slate-50 rounded-xl border border-transparent focus:bg-white focus:border-indigo-300 focus:outline-none"
          />
          <select
            value={broadcastCategory}
            onChange={(e) => setBroadcastCategory(e.target.value)}
            className="text-xs px-3 py-2 bg-slate-50 rounded-xl border border-transparent focus:bg-white focus:border-indigo-300 focus:outline-none"
          >
            <option value="Placements">Placements</option>
            <option value="Academics">Academics</option>
            <option value="Schedules">Schedules</option>
            <option value="General">General</option>
          </select>
        </div>

        <textarea
          required
          rows={2}
          value={broadcastContent}
          onChange={(e) => setBroadcastContent(e.target.value)}
          placeholder="Write the official announcement for all students..."
          className="w-full text-xs px-3.5 py-2 bg-slate-50 rounded-xl border border-transparent focus:bg-white focus:border-indigo-300 focus:outline-none resize-none"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-emerald-700">{broadcastStatus}</span>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Send size={13} />
            Publish Broadcast
          </button>
        </div>
      </form>

      {/* Main Content: Data Table (Users & Posts) + Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(15,23,42,0.04)] lg:col-span-2 overflow-hidden">
          <div className="p-5 border-b border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTable('users')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    activeTable === 'users'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Users ({users.length})
                </button>
                <button type="button" onClick={() => setActiveTable('events')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${activeTable === 'events' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Events ({events.length})</button>
                <button
                  type="button"
                  onClick={() => setActiveTable('posts')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    activeTable === 'posts'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Posts ({posts.length})
                </button>
              </div>

              <div className="relative flex-1 sm:flex-none sm:w-52">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${activeTable}...`}
                  className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 rounded-xl border border-transparent focus:bg-white focus:border-indigo-300 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="text-xs px-3 py-1.5 bg-slate-50 rounded-xl border border-transparent focus:outline-none"
              >
                <option value="All">All Roles</option>
                <option value="student">Student</option>
                <option value="admin">Admin</option>
              </select>

              {activeTable === 'users' && (
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="text-xs px-3 py-1.5 bg-slate-50 rounded-xl border border-transparent focus:outline-none"
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept === 'All' ? 'All Batches / Depts' : dept}
                    </option>
                  ))}
                </select>
              )}
              {activeTable === 'events' && <select value={eventStatusFilter} onChange={(e) => setEventStatusFilter(e.target.value)} className="text-xs px-3 py-1.5 bg-slate-50 rounded-xl border border-transparent focus:outline-none"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All statuses</option></select>}
            </div>
          </div>

          <div className="overflow-x-auto">
            {activeTable === 'events' ? (
              <div className="divide-y divide-slate-100">
                {events.filter((event) => eventStatusFilter === 'all' || event.status === eventStatusFilter).map((event) => (
                  <div key={event.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0"><p className="font-bold text-slate-900">{event.title}</p><p className="mt-1 text-xs text-slate-500">{new Date(event.startAt).toLocaleString()} · {event.location || 'No location'}</p><p className="mt-1 text-xs text-slate-600 line-clamp-2">{event.description}</p><span className={`mt-2 inline-block rounded-full px-2 py-1 text-[10px] font-bold uppercase ${event.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : event.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{event.status}</span></div>
                    <div className="flex shrink-0 flex-wrap gap-2"><button onClick={() => onUpdateEvent(event.id, { status: 'approved' })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white">Approve</button><button onClick={() => onUpdateEvent(event.id, { status: 'rejected', rejectionReason: 'Not approved by administration.' })} className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white">Reject</button><button onClick={() => onDeleteEvent(event.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600">Delete</button></div>
                  </div>
                ))}
                {events.filter((event) => eventStatusFilter === 'all' || event.status === eventStatusFilter).length === 0 && <p className="p-8 text-center text-xs text-slate-500">No {eventStatusFilter} events.</p>}
              </div>
            ) : activeTable === 'users' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3">User</th>
                    <th className="px-3 py-3">Batch / Dept</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={user.avatarUrl || null}
                            alt=""
                            className="w-8 h-8 rounded-full object-cover border border-slate-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{user.name}</p>
                            <p className="text-[11px] text-slate-500 truncate">@{user.handle}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {user.department || '—'}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateUserRole?.(user.id, user.role === 'admin' ? 'student' : 'admin')
                          }
                          disabled={user.id === currentUser?.id}
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer disabled:opacity-50 ${
                            user.role === 'admin'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                          }`}
                          title="Click to toggle role"
                        >
                          {user.role}
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewProfile?.(user)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="View profile"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={user.id === currentUser?.id}
                            onClick={() => onRemoveUser?.(user.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
                            title="Remove user"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-400">
                        No users match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3">Author</th>
                    <th className="px-3 py-3">Post Content</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPosts.map((post) => (
                    <tr key={post.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <p className="font-bold text-slate-900">{post.author?.name || '—'}</p>
                        <p className="text-[10px] text-slate-500 uppercase">{post.author?.role}</p>
                      </td>
                      <td className="px-3 py-3 text-slate-700 max-w-xs truncate">
                        {post.text}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeletePost?.(post.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete post"
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredPosts.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-5 py-8 text-center text-xs text-slate-400">
                        No posts match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Live Audit Trail */}
        <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Activity size={15} className="text-indigo-600" />
              Live Audit Trail
            </h3>
            <span className="text-[10px] font-mono text-slate-400">RECENT</span>
          </div>

          {auditLogs.length > 0 ? (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-slate-50 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="font-bold text-indigo-700">{log.action}</span>
                    <span className="text-slate-400">{log.time}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 line-clamp-2">{log.details}</p>
                  <p className="text-[10px] text-slate-500">By {log.user}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-8 bg-slate-50 rounded-xl">
              No recent activity yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { Bell, Home, Shield, LogOut, Search, X, Users, UserPlus, Sun, Moon, MessageSquare } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Navbar({ currentUser, activeTab, setActiveTab, onLogout, unreadNotificationsCount }) {
  const { isDark, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const isHomeActive = activeTab === 'feed';
  const isRoomsActive = activeTab === 'rooms';
  const isProfileActive = activeTab === 'profile';
  const isNotificationsActive = activeTab === 'notifications';
  const isNetworkActive = activeTab === 'network';
  const isMessagesActive = activeTab === 'messages';

  return (
    <header
      id="navbar"
      className="h-16 bg-white border-b border-slate-200/80 flex items-center justify-between gap-4 px-4 sm:px-6 flex-shrink-0 sticky top-0 z-40 font-sans select-none"
    >
      {/* Left: project icon + name + search bar */}
      <div className="flex items-center gap-4 min-w-0 shrink-0 lg:flex-1 lg:max-w-md">
        <button
          onClick={() => setActiveTab('feed')}
          className="flex items-center gap-2.5 cursor-pointer focus:outline-none group shrink-0"
          title="ConnectSphere Home"
          id="navbar-brand-btn"
        >
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-base flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform"
          >
            C
          </span>
          <span className="font-display font-bold text-slate-900 tracking-tight text-lg leading-none group-hover:text-indigo-700 transition-colors">
            ConnectSphere
          </span>
        </button>

        <div className="hidden lg:flex flex-1 max-w-xs">
          <div className="relative w-full">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts, people, rooms..."
              className="w-full text-xs pl-9 pr-8 py-2 bg-slate-100/80 border border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-indigo-300 placeholder-slate-400 transition-all"
              id="navbar-search-input"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-all cursor-pointer"
                title="Clear search"
                id="navbar-search-clear-btn"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Center: primary navigation with icons and labels */}
      <nav aria-label="Primary" className="flex items-center justify-center gap-1.5 sm:gap-5 lg:gap-7 shrink-0">
        <button
          onClick={() => setActiveTab('feed')}
          className={`relative flex flex-col items-center justify-center gap-0.5 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            isHomeActive
              ? isDark
                ? 'navbar-active-item text-slate-900'
                : 'text-indigo-600 bg-indigo-50/70'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/70'
          }`}
          title="Home"
          aria-label="Home"
          id="navbar-home-btn"
        >
          <Home size={18} className={isHomeActive ? (isDark ? 'navbar-active-icon' : 'text-indigo-600 fill-indigo-600/15') : ''} />
          <span className="hidden sm:inline text-[11px] font-semibold leading-none whitespace-nowrap">Home</span>
          {isHomeActive && (
            <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-indigo-600" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('network')}
          aria-label="My Network"
          aria-current={isNetworkActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            isNetworkActive
              ? isDark
                ? 'navbar-active-item text-slate-900'
                : 'text-indigo-600 bg-indigo-50/70'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/70'
          }`}
          title="My Network"
          id="navbar-network-btn"
        >
          <UserPlus size={18} className={isNetworkActive ? (isDark ? 'navbar-active-icon' : 'text-indigo-600') : ''} />
          <span className="hidden sm:inline text-[11px] font-semibold leading-none whitespace-nowrap">My Network</span>
          {isNetworkActive && (
            <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-indigo-600" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('messages')}
          aria-label="Messages"
          aria-current={isMessagesActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            isMessagesActive
              ? isDark
                ? 'navbar-active-item text-slate-900'
                : 'text-indigo-600 bg-indigo-50/70'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/70'
          }`}
          title="Messages"
          id="navbar-messages-btn"
        >
          <MessageSquare size={18} className={isMessagesActive ? (isDark ? 'navbar-active-icon' : 'text-indigo-600') : ''} />
          <span className="hidden sm:inline text-[11px] font-semibold leading-none whitespace-nowrap">Messages</span>
          {isMessagesActive && (
            <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-indigo-600" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('notifications')}
          aria-label={`Notifications${unreadNotificationsCount > 0 ? `, ${unreadNotificationsCount} unread` : ''}`}
          aria-current={isNotificationsActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            isNotificationsActive
              ? isDark
                ? 'navbar-active-item text-slate-900'
                : 'text-indigo-600 bg-indigo-50/70'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/70'
          }`}
          title="Notifications"
          id="navbar-notifications-btn"
        >
          <Bell size={18} className={isNotificationsActive ? (isDark ? 'navbar-active-icon' : 'text-indigo-600') : ''} />
          <span className="hidden sm:inline text-[11px] font-semibold leading-none whitespace-nowrap">Notifications</span>
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-0.5 right-1 sm:right-2.5 min-w-4 text-center text-[10px] font-bold px-1 py-0.5 rounded-full bg-indigo-600 text-white leading-none shadow-sm">
              {unreadNotificationsCount}
            </span>
          )}
          {isNotificationsActive && (
            <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-indigo-600" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('rooms')}
          className={`relative flex flex-col items-center justify-center gap-0.5 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            isRoomsActive
              ? isDark
                ? 'navbar-active-item text-slate-900'
                : 'text-indigo-600 bg-indigo-50/70'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/70'
          }`}
          title="Campus Rooms"
          aria-label="Campus Rooms"
          id="navbar-rooms-btn"
        >
          <Users size={18} className={isRoomsActive ? (isDark ? 'navbar-active-icon' : 'text-indigo-600') : ''} />
          <span className="hidden sm:inline text-[11px] font-semibold leading-none whitespace-nowrap">Campus Rooms</span>
          {isRoomsActive && (
            <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-indigo-600" />
          )}
        </button>
      </nav>

      {/* Right: theme + profile + logout */}
      <div className="flex items-center justify-end gap-1.5 sm:gap-2.5 shrink-0 lg:flex-1 lg:max-w-md">
        <button
          onClick={toggleTheme}
          className="flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200 transition-all cursor-pointer"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          id="navbar-theme-toggle"
        >
          <span className={`p-1 rounded-full transition-all ${isDark ? 'bg-slate-800 text-amber-400 shadow-sm' : 'text-slate-400'}`}>
            <Moon size={13} />
          </span>
          <span className={`p-1 rounded-full transition-all ${!isDark ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-400'}`}>
            <Sun size={13} />
          </span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full transition-all cursor-pointer border group ${
            isProfileActive
              ? isDark
                ? 'navbar-active-item border-white'
                : 'bg-indigo-50/60 border-indigo-200'
              : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
          }`}
          title={currentUser.name ? `${currentUser.name} (View Profile)` : 'View Profile'}
          id="navbar-profile-btn"
        >
          <span className="relative shrink-0">
            <img
              src={currentUser.avatarUrl || null}
              alt={currentUser.name || 'User Avatar'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-slate-200 group-hover:scale-105 transition-transform"
            />
            {currentUser.role === 'admin' && (
              <span className="absolute -bottom-0.5 -right-0.5 bg-amber-500 text-slate-950 p-0.5 rounded-full border border-white shadow-sm">
                <Shield size={8} className="fill-current" />
              </span>
            )}
          </span>
          <span className="text-left min-w-0 hidden sm:block">
            <span className="block text-xs font-bold text-slate-900 truncate tracking-tight leading-none">
              {currentUser.name}
            </span>
            <span className="block text-[10px] text-slate-500 truncate mt-0.5">@{currentUser.handle}</span>
          </span>
        </button>

        <button
          onClick={onLogout}
          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer border border-transparent hover:border-rose-100"
          title="Logout"
          aria-label="Logout"
          id="navbar-logout-btn"
        >
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Send, Users, Hash, Sparkles, Plus, Globe, Lock, Eye, EyeOff, Trash2, X, Search, BookOpen, MessageCircle, Paperclip } from 'lucide-react';

export default function RoomsView({
  currentUser,
  rooms,
  roomMessages,
  onAddRoomMessage,
  onCreateRoom,
  onVerifyRoomPassword,
  onDeleteRoom,
  unlockedRoomIds,
  users,
  selectedRoomId,
  setSelectedRoomId
}) {
  const [typedMessage, setTypedMessage] = useState('');
  const [roomAttachment, setRoomAttachment] = useState(null);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [roomDescription, setRoomDescription] = useState('');
  const [roomVisibility, setRoomVisibility] = useState('public');
  const [roomPassword, setRoomPassword] = useState('');
  const [showRoomPassword, setShowRoomPassword] = useState(false);
  const [createError, setCreateError] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [showJoinPassword, setShowJoinPassword] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [pendingDeleteRoomId, setPendingDeleteRoomId] = useState('');
  const [isDeletingRoom, setIsDeletingRoom] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [roomSearch, setRoomSearch] = useState('');
  const chatBottomRef = useRef(null);

  const isAdmin = currentUser?.role === 'admin';
  const currentUserId = currentUser?.id || currentUser?._id;

  // Admins can delete any room; everyone else can delete rooms they created.
  // Rooms without an owner (created before ownership tracking) are deletable by anyone.
  const canDeleteRoom = (room) => {
    if (!room) return false;
    if (isAdmin) return true;
    if (!room.createdBy) return true;
    return Boolean(currentUserId && room.createdBy === currentUserId);
  };

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);
  const isSelectedPrivate = selectedRoom && (selectedRoom.isPrivate || selectedRoom.visibility === 'private');
  const isSelectedUnlocked = !isSelectedPrivate || unlockedRoomIds.includes(selectedRoomId);
  const currentMessages = roomMessages.filter((m) => m.roomId === selectedRoomId);
  const filteredRooms = rooms.filter((room) => {
    const search = roomSearch.trim().toLowerCase();
    return (
      !search ||
      room.name?.toLowerCase().includes(search) ||
      room.description?.toLowerCase().includes(search)
    );
  });

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages]);

  useEffect(() => {
    if (!selectedRoomId && rooms.length > 0) {
      setSelectedRoomId(rooms[0].id);
    }
  }, [rooms, selectedRoomId, setSelectedRoomId]);

  const resetCreateRoomForm = React.useCallback(() => {
    setRoomName('');
    setRoomDescription('');
    setRoomVisibility('public');
    setRoomPassword('');
    setShowRoomPassword(false);
    setCreateError('');
    setShowCreateRoom(false);
  }, []);

  const handleCreateRoomSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!roomName.trim()) return;
    if (roomVisibility === 'private' && !roomPassword.trim()) {
      setCreateError('Private rooms require a password.');
      return;
    }

    const result = await onCreateRoom({
      name: roomName.trim(),
      description: roomDescription.trim(),
      visibility: roomVisibility,
      password: roomVisibility === 'private' ? roomPassword.trim() : ''
    });

    if (result && result.ok === false) {
      setCreateError(result.message || 'Failed to create room.');
      return;
    }

    setRoomName('');
    setRoomDescription('');
    setRoomVisibility('public');
    setRoomPassword('');
    setShowRoomPassword(false);
    setShowCreateRoom(false);
  };

  // Clear join-password state whenever the selection changes
  useEffect(() => {
    setJoinPassword('');
    setJoinError('');
    setShowJoinPassword(false);
  }, [selectedRoomId]);

  const handleJoinPrivateRoom = async (e) => {
    e.preventDefault();
    setJoinError('');
    if (!joinPassword.trim() || !selectedRoomId) return;
    setIsVerifying(true);
    const result = await onVerifyRoomPassword(selectedRoomId, joinPassword.trim());
    setIsVerifying(false);
    if (!result || result.ok === false) {
      setJoinError((result && result.message) || 'Incorrect room password.');
      return;
    }
    setJoinPassword('');
  };

  const confirmDeleteRoom = async (roomId) => {
    setIsDeletingRoom(true);
    setDeleteError('');
    const result = await onDeleteRoom(roomId);
    setIsDeletingRoom(false);
    if (result && result.ok === false) {
      setDeleteError(result.message || 'Failed to delete room.');
      return;
    }
    setPendingDeleteRoomId('');
  };

  const cancelDeleteRoom = () => {
    if (isDeletingRoom) return;
    setPendingDeleteRoomId('');
    setDeleteError('');
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if ((!typedMessage.trim() && !roomAttachment) || !selectedRoomId) return;

    onAddRoomMessage(selectedRoomId, typedMessage, roomAttachment);
    setTypedMessage('');
    setRoomAttachment(null);
  };

  useEffect(() => {
    if (!showCreateRoom) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        resetCreateRoomForm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCreateRoom, resetCreateRoomForm]);

  useEffect(() => {
    if (!pendingDeleteRoomId) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') cancelDeleteRoom();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingDeleteRoomId, isDeletingRoom]);

  const createRoomDialog = showCreateRoom && createPortal((
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) resetCreateRoomForm();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-room-title"
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              Connect Sphere · Community
            </p>
            <h2 id="create-room-title" className="mt-1 font-display text-lg font-extrabold text-slate-900">
              Create a campus room
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Start a space for your campus community.
            </p>
          </div>
          <button
            type="button"
            onClick={resetCreateRoomForm}
            aria-label="Close create room dialog"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreateRoomSubmit} className="space-y-4 p-5 sm:p-6">
          <div>
            <label htmlFor="room-name" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Room name
            </label>
            <input
              id="room-name"
              type="text"
              placeholder="e.g. CSE Study Circle"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              required
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="room-description" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Description <span className="font-medium normal-case tracking-normal text-slate-400">· optional</span>
            </label>
            <textarea
              id="room-description"
              placeholder="What will people share or work on here?"
              value={roomDescription}
              onChange={(e) => setRoomDescription(e.target.value)}
              rows={3}
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <fieldset>
            <legend className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Room access
            </legend>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRoomVisibility('public')}
                aria-pressed={roomVisibility === 'public'}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${roomVisibility === 'public' ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50'}`}
              >
                <Globe size={14} />
                Public
              </button>
              <button
                type="button"
                onClick={() => setRoomVisibility('private')}
                aria-pressed={roomVisibility === 'private'}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${roomVisibility === 'private' ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50'}`}
              >
                <Lock size={14} />
                Private
              </button>
            </div>
          </fieldset>

          {roomVisibility === 'private' && (
            <div className="relative">
              <label htmlFor="room-password" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Room password
              </label>
              <input
                id="room-password"
                type={showRoomPassword ? 'text' : 'password'}
                placeholder="Choose a password"
                value={roomPassword}
                onChange={(e) => setRoomPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 pr-11 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                required
              />
              <button
                type="button"
                onClick={() => setShowRoomPassword((prev) => !prev)}
                className="absolute right-3 top-[2.35rem] text-slate-400 transition-colors hover:text-slate-700"
                title={showRoomPassword ? 'Hide password' : 'Show password'}
                aria-label={showRoomPassword ? 'Hide password' : 'Show password'}
              >
                {showRoomPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          )}

          {createError && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
              {createError}
            </p>
          )}

          <div className="flex gap-2 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={!roomName.trim() || (roomVisibility === 'private' && !roomPassword.trim())}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={16} />
              Create room
            </button>
            <button
              type="button"
              onClick={resetCreateRoomForm}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  ), document.body);

  const pendingDeleteRoom = rooms.find((room) => room.id === pendingDeleteRoomId);
  const deleteRoomDialog = pendingDeleteRoom && createPortal((
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) cancelDeleteRoom();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-room-title"
        aria-describedby="delete-room-description"
        className="w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Trash2 size={20} />
        </div>
        <h2 id="delete-room-title" className="mt-4 text-center font-display text-lg font-extrabold text-slate-900">
          Delete this room?
        </h2>
        <p id="delete-room-description" className="mt-2 text-center text-sm leading-relaxed text-slate-500">
          <span className="font-semibold text-slate-700">{pendingDeleteRoom.name}</span> and its messages will be permanently deleted.
        </p>
        {deleteError && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {deleteError}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={cancelDeleteRoom}
            disabled={isDeletingRoom}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => confirmDeleteRoom(pendingDeleteRoom.id)}
            disabled={isDeletingRoom}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={13} />
            {isDeletingRoom ? 'Deleting...' : 'Delete room'}
          </button>
        </div>
      </section>
    </div>
  ), document.body);

  if (rooms.length === 0) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50 p-4 sm:p-6 font-sans">
        <div className="max-w-6xl mx-auto">
          <header className="mb-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">
              Connect Sphere · Community
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Campus rooms
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Find your people, share ideas, and make campus projects happen.
            </p>
          </header>

          <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <section className="relative flex min-h-[280px] flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 p-7 sm:p-10 text-white">
              <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border-[36px] border-white/5" />
              <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full border-[42px] border-white/5" />
              <div className="relative z-10">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-sm">
                  <Hash size={23} />
                </span>
                <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-200">
                  Your campus, together
                </p>
                <h2 className="mt-2 max-w-md font-display text-2xl sm:text-3xl font-extrabold leading-tight">
                  Start a room for what you care about.
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-indigo-100/80">
                  Create a space for study groups, placements, events, side projects, or the conversations in between.
                </p>
              </div>
              <div className="relative z-10 mt-8 flex flex-wrap gap-2">
                {[
                  { label: 'Study groups', icon: BookOpen },
                  { label: 'Peer discussions', icon: MessageCircle },
                  { label: 'Campus projects', icon: Sparkles },
                ].map(({ label, icon: Icon }) => (
                  <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-medium text-white/90">
                    <Icon size={12} />
                    {label}
                  </span>
                ))}
              </div>
            </section>

            <section className="p-6 sm:p-8">
              <div className="mb-5">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Create the first room
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Give your community a name and choose who can join.
                </p>
              </div>

              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-xs text-slate-600">
                  Make the first space for your campus community.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateRoom(true)}
                  className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-indigo-700"
                >
                  <Plus size={14} />
                  Create first room
                </button>
              </div>
            </section>
          </div>
        </div>
        {createRoomDialog}
        {deleteRoomDialog}
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-[calc(100dvh-4rem)] flex flex-col overflow-hidden bg-slate-50 p-3 sm:p-5 font-sans">
      <header className="mb-4 flex shrink-0 items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">
            Connect Sphere · Community
          </p>
          <h1 className="mt-1 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Campus rooms
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Meet, learn, and build together with your campus community.
          </p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-[10px] font-semibold text-indigo-700">
          <Users size={12} />
          {rooms.length} {rooms.length === 1 ? 'room' : 'rooms'}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden lg:flex-row">
      <div className="flex w-full shrink-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm max-h-[42vh] lg:max-h-none lg:w-72">
        <div className="flex flex-col min-h-0 flex-1">
          <div className="p-5 pb-4">
            <h3 className="font-display font-bold text-slate-900 text-sm tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                <Hash size={15} className="text-indigo-600" />
              </span>
              Your spaces
              <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-500">
                {rooms.length}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
              Join a conversation or start a new one.
            </p>
          </div>

          <div className="px-4 pb-3 space-y-2">
            <label className="relative block">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={roomSearch}
                onChange={(e) => setRoomSearch(e.target.value)}
                placeholder="Search rooms"
                aria-label="Search campus rooms"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs text-slate-700 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setCreateError('');
                setShowCreateRoom(true);
              }}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Plus size={14} />
              Create a room
            </button>
          </div>

          <div className="px-3 pb-3 space-y-1.5 overflow-y-auto flex-1 min-h-0">
            {filteredRooms.length === 0 && (
              <p className="px-3 py-6 text-center text-xs text-slate-400">
                No rooms match “{roomSearch}”.
              </p>
            )}
            {filteredRooms.map((room) => {
              const isSelected = room.id === selectedRoomId;
              const isPrivateRoom = room.isPrivate || room.visibility === 'private';

              return (
                <div
                  key={room.id}
                  className={`group flex items-stretch rounded-2xl border transition-all ${
                    isSelected
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-sm'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-50 hover:border-slate-200'
                  }`}
                >
                  <button
                    onClick={() => setSelectedRoomId(room.id)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-xs text-left transition-all font-semibold cursor-pointer"
                  >
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      {isPrivateRoom ? <Lock size={13} /> : <Hash size={14} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="block truncate">{room.name}</span>
                        {isPrivateRoom && (
                          <span className="rounded bg-white px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-slate-500">
                            Private
                          </span>
                        )}
                      </span>
                      <span className={`block text-[10px] font-medium truncate mt-0.5 ${isSelected ? 'text-indigo-500' : 'text-slate-400'}`}>
                        {room.participantsCount || 0} {room.participantsCount === 1 ? 'peer' : 'peers'}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="m-3 mt-0 p-4 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-950 relative overflow-hidden shrink-0">
          <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider mb-1.5 relative z-10">
            <Sparkles size={11} className="text-indigo-600" />
            <span>Campus tip</span>
          </div>
          <p className="leading-relaxed text-[11px] text-indigo-800 relative z-10">
            Need private tutoring? Find peers in Direct Messages for a one-to-one chat.
          </p>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 bg-white border border-slate-200 rounded-3xl shadow-sm relative overflow-hidden min-w-0">
        {selectedRoom ? (
          <>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-white z-10 shrink-0">
              <div className="min-w-0 flex items-center gap-3">
                <span className="w-9 h-9 rounded-2xl bg-slate-900 flex items-center justify-center shrink-0">
                  {isSelectedPrivate ? <Lock size={14} className="text-white" /> : <Hash size={15} className="text-white" />}
                </span>
                <div className="min-w-0">
                  <h2 className="font-display font-extrabold text-slate-900 text-sm truncate tracking-tight flex items-center gap-2">
                    {selectedRoom.name}
                    {isSelectedPrivate && (
                      <span className="text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-900 text-white shrink-0">
                        Private
                      </span>
                    )}
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {selectedRoom.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1.5 text-[10px] font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active Channel
                </div>

                <button
                  onClick={() => {
                    setDeleteError('');
                    setPendingDeleteRoomId(selectedRoom.id);
                  }}
                  className="flex items-center gap-1.5 text-[10px] font-bold bg-white border border-slate-200 hover:border-rose-300 hover:bg-rose-50 px-2.5 py-1 rounded-full text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                  title={canDeleteRoom(selectedRoom) ? 'Delete room' : 'Delete room (admin or room creator only)'}
                >
                  <Trash2 size={12} />
                  Delete
                </button>
              </div>
            </div>

            {!isSelectedUnlocked ? (
              <div className="flex-1 flex items-center justify-center p-6 bg-slate-50/60 min-h-0">
                <form onSubmit={handleJoinPrivateRoom} className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-center">
                  <span className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 flex items-center justify-center">
                    <Lock size={20} className="text-indigo-600" />
                  </span>
                  <h3 className="font-display font-bold text-slate-900 text-sm mt-3">
                    This room is private
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Enter the room password to view messages and join the conversation.
                  </p>
                  <div className="relative mt-4">
                    <input
                      type={showJoinPassword ? 'text' : 'password'}
                      placeholder="Room password"
                      value={joinPassword}
                      onChange={(e) => setJoinPassword(e.target.value)}
                      className="w-full text-xs px-3.5 py-2.5 pr-10 bg-slate-100 border border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-indigo-300 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowJoinPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showJoinPassword ? 'Hide password' : 'Show password'}
                    >
                      {showJoinPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  {joinError && (
                    <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 mt-3">
                      {joinError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={!joinPassword.trim() || isVerifying}
                    className="w-full mt-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    {isVerifying ? 'Verifying...' : 'Unlock Room'}
                  </button>
                </form>
              </div>
            ) : (
            <>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/60 min-h-0">
              {currentMessages.length > 0 ? (
                currentMessages.map((msg) => {
                  const isMe = msg.sender.id === currentUser.id;

                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 max-w-[85%] ${isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                    >
                      <img
                        src={msg.sender.avatarUrl}
                        alt={msg.sender.name}
                        className="w-8 h-8 rounded-full object-cover border border-slate-100 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 mb-1 text-[10px]">
                          <span className="font-extrabold text-slate-900">{msg.sender.name}</span>
                          {msg.sender.role === 'admin' && (
                            <span className="text-[8px] font-mono font-bold bg-amber-50 border border-amber-200 text-amber-700 px-1 rounded">
                              Admin
                            </span>
                          )}
                          <span className="text-slate-400 font-mono text-[9px]">
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>

                        <div
                          className={`text-xs p-3 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                            isMe
                              ? 'bg-indigo-600 text-white rounded-tr-none'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                          }`}
                        >
                          {msg.text}
                          {msg.attachment && (
                            msg.attachment.mimeType?.startsWith('image/')
                              ? <img src={msg.attachment.url} alt={msg.attachment.filename} className="mt-2 max-w-full rounded-lg" />
                              : <a href={msg.attachment.url} target="_blank" rel="noreferrer" className="mt-2 block underline">{msg.attachment.filename}</a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-24 text-slate-400 text-xs font-semibold">
                  <Hash size={24} className="mx-auto text-slate-300 mb-2" />
                  Nothing has been posted in this room yet. Send the first greeting!
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            <div className="p-4 bg-white border-t border-slate-100 shrink-0">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <label className="p-2.5 rounded-xl bg-slate-100 text-slate-500 hover:text-indigo-600 cursor-pointer shrink-0" title="Attach an image or file">
                  <Paperclip size={14} />
                  <input type="file" className="hidden" onChange={(e) => setRoomAttachment(e.target.files?.[0] || null)} disabled={!isSelectedUnlocked} />
                </label>
                <input
                  type="text"
                  placeholder={isSelectedUnlocked ? `Send a message to #${selectedRoom?.name || 'room'}...` : 'Unlock this room to send messages...'}
                  value={typedMessage}
                  onChange={(e) => setTypedMessage(e.target.value)}
                  disabled={!isSelectedUnlocked}
                  className="flex-1 text-xs px-4 py-2.5 bg-slate-100 border border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-indigo-300 placeholder-slate-400 transition-all min-w-0 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={(!typedMessage.trim() && !roomAttachment) || !isSelectedUnlocked}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 text-white p-2.5 rounded-xl flex items-center justify-center cursor-pointer transition-all shadow-sm shrink-0"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
            </>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center px-6">
            <div className="text-center text-slate-400">
              <Hash size={28} className="mx-auto text-slate-300 mb-3" />
              <p className="text-sm font-bold">No room selected.</p>
              <p className="text-xs mt-1">
                Select a room from the left panel or create a new one.
              </p>
            </div>
          </div>
        )}
      </div>
      {createRoomDialog}
      {deleteRoomDialog}
    </div>
    </div>
  );
}

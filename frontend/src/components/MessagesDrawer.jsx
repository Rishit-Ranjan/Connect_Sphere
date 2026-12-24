/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import MessagesView from './MessagesView';

export default function MessagesDrawer({
  isOpen,
  onClose,
  returnFocusRef,
  currentUser,
  users,
  directMessages,
  onSendDirectMessage,
  selectedRecipient,
  setSelectedRecipient
}) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      closeButtonRef.current?.focus();
    } else {
      returnFocusRef.current?.focus();
    }
  }, [isOpen, returnFocusRef]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <div className={`messages-drawer-layer ${isOpen ? 'is-open' : ''}`} aria-hidden={!isOpen}>
      <button
        type="button"
        className="messages-drawer-backdrop"
        onClick={onClose}
        tabIndex={isOpen ? 0 : -1}
        aria-label="Close messages"
      />
      <section
        role="dialog"
        aria-modal={isOpen}
        aria-label="Messages"
        className={`messages-drawer-panel relative ${isOpen ? 'is-open' : ''}`}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-20 rounded-lg bg-white/90 p-2 text-slate-500 shadow-sm ring-1 ring-slate-200 transition-colors hover:text-slate-900 hover:bg-white cursor-pointer"
          aria-label="Close messages"
        >
          <X size={17} />
        </button>
        <MessagesView
          currentUser={currentUser}
          users={users}
          directMessages={directMessages}
          onSendDirectMessage={onSendDirectMessage}
          selectedRecipient={selectedRecipient}
          setSelectedRecipient={setSelectedRecipient}
          isDrawer
        />
      </section>
    </div>
  );
}

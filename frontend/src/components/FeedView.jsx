/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef, useState } from 'react';
import { API_URL, resolveApiAssetUrl } from '../config/api';
import { getAuthToken } from '../utils/authToken';
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Image as ImageIcon,
  Paperclip,
  Send,
  Trash2,
  FileText,
  X,
  Pencil,
  Megaphone,
  ArrowUpRight
} from 'lucide-react';

function PostImage({ imageUrl }) {
  const [imageSrc, setImageSrc] = useState('');

  useEffect(() => {
    setImageSrc('');
    if (!imageUrl?.startsWith('/api/posts/images/')) {
      setImageSrc(resolveApiAssetUrl(imageUrl));
      return undefined;
    }

    const controller = new AbortController();
    let objectUrl;
    let cancelled = false;
    const token = getAuthToken();

    fetch(resolveApiAssetUrl(imageUrl), {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load post image (${response.status}).`);
        }
        return response.blob();
      })
      .then((imageBlob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(imageBlob);
        setImageSrc(objectUrl);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('Error loading post image:', error);
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageUrl]);

  if (!imageSrc) return null;
  return (
    <img
      src={imageSrc}
      alt="Post attachment"
      className="w-full h-full object-cover"
      referrerPolicy="no-referrer"
    />
  );
}

export default function FeedView({
  currentUser,
  posts,
  onAddPost,
  onDeletePost,
  onEditPost,
  onLikePost,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onViewProfile,
  notificationTarget,
  onNavigateTab,
  urgentNotices = []
}) {
  const fileInputRef = useRef(null);
  const attachmentInputRef = useRef(null);

  const [activeFilter, setActiveFilter] = useState('All');
  const [dismissedBannerId, setDismissedBannerId] = useState(null);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [newPostText, setNewPostText] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [postError, setPostError] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [editingPostId, setEditingPostId] = useState(null);
  const [editPostText, setEditPostText] = useState('');
  const [postActionError, setPostActionError] = useState('');
  const [savingPostId, setSavingPostId] = useState(null);
  const [highlightedCommentId, setHighlightedCommentId] = useState(null);
  const [editingComment, setEditingComment] = useState(null);
  const [editCommentText, setEditCommentText] = useState('');
  const [commentActionError, setCommentActionError] = useState('');

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview('');
      return undefined;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  useEffect(() => {
    if (notificationTarget?.type === 'comment' && notificationTarget.postId) {
      setExpandedComments((previous) => ({
        ...previous,
        [notificationTarget.postId]: true,
      }));
    }
  }, [notificationTarget]);

  useEffect(() => {
    if (!notificationTarget?.postId) return;
    if (
      notificationTarget.type === 'comment' &&
      !expandedComments[notificationTarget.postId]
    ) {
      return;
    }

    const targetId =
      notificationTarget.type === 'comment' && notificationTarget.commentId
        ? `feed-comment-${notificationTarget.commentId}`
        : `feed-post-${notificationTarget.postId}`;
    const targetElement = document.getElementById(targetId);
    targetElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    if (notificationTarget.commentId) {
      setHighlightedCommentId(notificationTarget.commentId);
      const timeoutId = window.setTimeout(() => {
        setHighlightedCommentId(null);
      }, 2500);
      return () => window.clearTimeout(timeoutId);
    }
  }, [notificationTarget, expandedComments]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setPostError('');
    if (!newPostText.trim()) {
      setPostError('Post text is required.');
      return;
    }

    setIsPosting(true);
    try {
      await onAddPost({
        text: newPostText,
        image: selectedImage
      });

      setNewPostText('');
      setSelectedImage(null);
      setAttachedFile(null);
    } catch (error) {
      setPostError(error.message || 'Failed to create post.');
    } finally {
      setIsPosting(false);
    }
  };

  const handleAttachmentSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setAttachedFile(file);
    }
    event.target.value = '';
  };

  const handlePostComment = (postId) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    onAddComment(postId, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    setExpandedComments((prev) => ({ ...prev, [postId]: true }));
  };

  const handleSaveComment = async (postId, commentId) => {
    const text = editCommentText.trim();
    if (!text) {
      setCommentActionError('Comment cannot be empty.');
      return;
    }

    setCommentActionError('');
    try {
      await onEditComment(postId, commentId, text);
      setEditingComment(null);
      setEditCommentText('');
    } catch (error) {
      setCommentActionError(error.message || 'Failed to edit comment.');
    }
  };

  const handleRemoveComment = async (postId, commentId) => {
    setCommentActionError('');
    try {
      await onDeleteComment(postId, commentId);
    } catch (error) {
      setCommentActionError(error.message || 'Failed to delete comment.');
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    setPostError('');
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setPostError('Choose a JPG, PNG, or WebP image.');
      } else if (file.size > 5 * 1024 * 1024) {
        setPostError('Choose an image no larger than 5 MB.');
      } else {
        setSelectedImage(file);
      }
    }
    event.target.value = '';
  };

  const canManagePost = (post) => {
    if (currentUser?.role === 'admin') return true;

    const currentUserId = currentUser?.id || currentUser?._id;
    const authorId = post.author?.id || post.author?._id;
    return currentUserId != null && authorId != null &&
      String(currentUserId) === String(authorId);
  };

  const handleStartEdit = (post) => {
    setPostActionError(null);
    setEditingPostId(post.id);
    setEditPostText(post.text);
  };

  const handleSaveEdit = async (postId) => {
    if (!editPostText.trim()) return;
    setSavingPostId(postId);
    setPostActionError(null);
    try {
      const result = await onEditPost(postId, editPostText.trim());
      if (result?.ok === false) {
        setPostActionError({ postId, message: result.message || 'Failed to edit post.' });
        return;
      }
      setEditingPostId(null);
      setEditPostText('');
    } catch (error) {
      setPostActionError({ postId, message: error.message || 'Failed to edit post.' });
    } finally {
      setSavingPostId(null);
    }
  };

  const handleDeletePost = async (postId) => {
    setPostActionError(null);
    try {
      const result = await onDeletePost(postId);
      if (result?.ok === false) {
        setPostActionError({ postId, message: result.message || 'Failed to delete post.' });
      }
    } catch (error) {
      setPostActionError({ postId, message: error.message || 'Failed to delete post.' });
    }
  };

  const handleCancelEdit = () => {
    setEditingPostId(null);
    setEditPostText('');
  };

  const filterOptions = ['All', 'Announcements', 'Placements', 'Study Notes'];

  const filteredPosts = posts.filter((post) => {
    const content = `${post.text || ''} ${post.fileName || ''}`.toLowerCase();
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Announcements') return post.author?.role === 'admin';
    if (activeFilter === 'Placements') {
      return /\b(placement|drive|recruit|recruitment|internship|job|ctc|resume|interview|hire|hiring|package|offer|tcs|infosys|wipro|google|microsoft|amazon)\b/.test(content);
    }
    if (activeFilter === 'Study Notes') {
      return (
        !!post.imageUrl ||
        !!post.fileName ||
        /\b(notes?|exam|study|midterm|assignment|lecture|syllabus|slides|unit|pdf|resource|handwritten|lab|project)\b/.test(content)
      );
    }
    return true;
  });

  const pinnedUrgentNotice = urgentNotices.find((n) => n.id !== dismissedBannerId);

  const getPostTags = (post) => {
    const content = `${post.text || ''} ${post.fileName || ''}`.toLowerCase();
    const tags = [];
    if (post.author?.role === 'admin') tags.push({ label: 'ANNOUNCEMENT', tone: 'amber' });
    if (/\b(placement|drive|recruit|recruitment|internship|job|ctc|resume|interview|hire|hiring|package|offer)\b/.test(content)) {
      tags.push({ label: 'PLACEMENT', tone: 'emerald' });
    }
    if (post.fileName) {
      const ext = post.fileName.split('.').pop()?.toUpperCase();
      tags.push({ label: ext === 'PDF' ? 'PDF' : 'FILE', tone: 'blue' });
    } else if (/\b(notes?|exam|study|midterm|assignment|lecture|syllabus|slides|unit|handwritten|lab)\b/.test(content)) {
      tags.push({ label: 'COURSE MATERIAL', tone: 'blue' });
    }
    if (/\b(deadline|closes|last date|due)\b/.test(content)) {
      tags.push({ label: 'DEADLINE', tone: 'rose' });
    }
    if (tags.length === 0) {
      tags.push({ label: 'SOCIAL', tone: 'purple' });
    }
    return tags;
  };

  return (
    <div className="flex-1 p-4 sm:p-6 space-y-5 max-w-3xl mx-auto font-sans">
      {pinnedUrgentNotice && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-900 shadow-sm">
          <button
            type="button"
            onClick={() => onNavigateTab?.('notices')}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            <Megaphone size={15} className="text-indigo-600 shrink-0" />
            <span className="text-xs font-semibold truncate group-hover:underline">
              {pinnedUrgentNotice.title}
            </span>
            <ArrowUpRight size={13} className="text-indigo-500 shrink-0 hidden sm:inline" />
          </button>
          <button
            type="button"
            onClick={() => setDismissedBannerId(pinnedUrgentNotice.id)}
            className="p-1 rounded-lg text-indigo-500 hover:text-indigo-800 hover:bg-indigo-100/70 transition-colors cursor-pointer shrink-0"
            aria-label="Dismiss announcement"
            title="Dismiss"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl tracking-tight">Home</h1>
          <p className="text-slate-500 text-xs mt-1">Share projects, thoughts, announcements, and campus updates.</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {filterOptions.map((option) => {
            const isSelected = activeFilter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setActiveFilter(option)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200/80 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
        <form onSubmit={handleCreatePost}>
          <div className="flex gap-3 items-start">
            <img
              src={currentUser.avatarUrl || null}
              alt={currentUser.name || 'User Avatar'}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-slate-100 shrink-0 mt-0.5"
            />
            <div className="flex-1">
              <textarea
                value={newPostText}
                onChange={(e) => setNewPostText(e.target.value)}
                placeholder={`What's on your mind, ${currentUser.name.split(' ')[0]}?`}
                rows={2}
                className="w-full text-sm text-slate-800 placeholder-slate-400 resize-none bg-slate-50 rounded-xl px-3.5 py-2.5 border border-transparent focus:bg-white focus:border-indigo-200 focus:ring-0 focus:outline-none transition-colors"
              />

              {selectedImage && (
                <div className="relative mt-3 rounded-2xl overflow-hidden border border-slate-100 group max-h-[220px]">
                  <img src={imagePreview} alt="Attachment Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImage(null);
                      setPostError('');
                    }}
                    className="absolute top-2 right-2 bg-slate-900/80 hover:bg-slate-900 text-white p-1 rounded-full cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}
              {postError && (
                <p role="alert" className="mt-2 text-xs text-rose-600">{postError}</p>
              )}

              {attachedFile && (
                <div className="flex items-center justify-between mt-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs">
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <FileText size={14} className="text-slate-400" />
                    <span className="truncate max-w-[180px]">{attachedFile.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      ({(attachedFile.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-3.5 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                ref={fileInputRef}
                onChange={handleImageUpload}
                className="hidden"
              />
              <input
                type="file"
                ref={attachmentInputRef}
                onChange={handleAttachmentSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => {
                  fileInputRef.current?.click();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  selectedImage
                    ? 'text-indigo-700 bg-indigo-50'
                    : 'text-slate-700 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <ImageIcon size={14} className="text-slate-500" />
                <span>Upload Image</span>
              </button>

              <button
                type="button"
                onClick={() => attachmentInputRef.current?.click()}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  attachedFile
                    ? 'text-indigo-700 bg-indigo-50'
                    : 'text-slate-700 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <Paperclip size={14} className="text-slate-500" />
                <span>Attach File</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={isPosting || (!newPostText.trim() && !selectedImage && !attachedFile)}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:pointer-events-none text-white font-semibold text-xs py-2 px-5 rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <span>{isPosting ? 'Posting…' : currentUser?.role === 'admin' ? 'Broadcast' : 'Post'}</span>
              <Send size={12} />
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-4">
        {filteredPosts.length > 0 ? (
          filteredPosts.map((post) => {
            const isCommentsExpanded = !!expandedComments[post.id];
            const hasLiked = !!post.likedByMe;
            const postTags = getPostTags(post);
            const isPlacement = postTags.some((t) => t.label === 'PLACEMENT');
            const isOfficialPlacement = post.author?.role === 'admin' && isPlacement;
            const isCourseMaterial = postTags.some((t) => t.label === 'COURSE MATERIAL');
            const isBookmarked = bookmarkedIds.includes(post.id);
            const toneMap = {
              purple: 'bg-purple-50 text-purple-700',
              amber: 'bg-amber-50 text-amber-800',
              emerald: 'bg-emerald-50 text-emerald-800',
              blue: 'bg-blue-50 text-blue-700',
              rose: 'bg-rose-50 text-rose-800'
            };

            return (
              <div
                id={`feed-post-${post.id}`}
                key={post.id}
                className={`bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] space-y-3.5 ${
                  isOfficialPlacement ? 'border-l-4 border-l-emerald-600' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onViewProfile?.(post.author)}
                      className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      aria-label={`View ${post.author.name}'s profile`}
                    >
                      <img
                        src={post.author.avatarUrl || null}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-slate-100"
                      />
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onViewProfile?.(post.author)}
                          className="truncate text-left text-sm font-bold text-slate-900 hover:text-indigo-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                        >
                          {post.author.name}
                        </button>
                        {post.author?.department && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 truncate max-w-[140px]">
                            {post.author.department}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 block mt-0.5 truncate">
                        @{post.author.handle}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                      {new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {post.author.role === 'admin' && (
                      <span className={`text-[10px] font-bold tracking-wide px-2.5 py-1 rounded-full border ${
                        isOfficialPlacement
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {isOfficialPlacement ? 'OFFICIAL PLACEMENT' : 'ADMIN BROADCAST'}
                      </span>
                    )}

                    {canManagePost(post) && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(post)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                          title="Edit post"
                        >
                          <Pencil size={13} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50/50 transition-colors cursor-pointer"
                          title="Remove post"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {postActionError?.postId === post.id && (
                  <p role="alert" className="text-[11px] font-medium text-rose-600">
                    {postActionError.message}
                  </p>
                )}

                {postTags.length > 0 && (
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {postTags.map((tag) => (
                        <span
                          key={tag.label}
                          className={`text-[10px] font-bold tracking-wide px-2 py-0.5 rounded-full ${toneMap[tag.tone] || toneMap.indigo}`}
                        >
                          {tag.label}
                        </span>
                      ))}
                    </div>
                    {isCourseMaterial && !isOfficialPlacement && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab?.('resources')}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        <span>Open Library</span>
                        <ArrowUpRight size={12} />
                      </button>
                    )}
                  </div>
                )}

                {editingPostId === post.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={editPostText}
                      onChange={(e) => setEditPostText(e.target.value)}
                      rows={3}
                      className="w-full text-xs text-slate-700 resize-none border border-slate-200 rounded-2xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(post.id)}
                        disabled={savingPostId === post.id}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
                      >
                        {savingPostId === post.id ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{post.text}</p>
                )}

                {post.imageUrl && (
                  <div className="rounded-2xl overflow-hidden bg-slate-100 aspect-video max-h-[380px]">
                    <PostImage imageUrl={post.imageUrl} />
                  </div>
                )}

                {post.fileName && (
                  <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-indigo-600 font-bold text-xs shadow-sm">
                        {post.fileName.split('.').pop()?.toUpperCase() || 'FILE'}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-850 truncate">{post.fileName}</h4>
                        <p className="text-[10px] text-slate-400">Mock Document • Click to Download</p>
                      </div>
                    </div>
                    <button
                      onClick={() => alert(`Simulated downloading resource file: ${post.fileName}`)}
                      className="text-[10px] text-slate-600 hover:text-indigo-600 border border-slate-200 hover:border-indigo-400 px-3 py-1 rounded-xl bg-white font-semibold transition-colors cursor-pointer"
                    >
                      Download
                    </button>
                  </div>
                )}

                {isOfficialPlacement && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigateTab?.('notices')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                    >
                      <span>Apply / View Details</span>
                      <ArrowUpRight size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBookmarkedIds((prev) =>
                          prev.includes(post.id) ? prev.filter((id) => id !== post.id) : [...prev, post.id]
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isBookmarked
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
                      <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-5 pt-3 border-t border-slate-100 text-slate-500">
                  <button
                    onClick={() => onLikePost(post.id)}
                    className={`flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${hasLiked ? 'text-rose-600' : 'hover:text-rose-600'}`}
                  >
                    <Heart size={14} fill={hasLiked ? 'currentColor' : 'none'} className={hasLiked ? 'scale-110' : ''} />
                    <span>{post.likesCount} Like{post.likesCount !== 1 ? 's' : ''}</span>
                  </button>

                  <button
                    onClick={() => setExpandedComments((prev) => ({ ...prev, [post.id]: !isCommentsExpanded }))}
                    className="flex items-center gap-1.5 text-[11px] font-semibold hover:text-slate-900 cursor-pointer"
                  >
                    <MessageCircle size={14} />
                    <span>{post.comments.length} Comment{post.comments.length !== 1 ? 's' : ''}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(post.text || window.location.href)}
                    className="flex items-center gap-1.5 text-[11px] font-semibold hover:text-indigo-600 cursor-pointer ml-auto"
                    title="Copy post text"
                  >
                    <Share2 size={14} />
                    <span>Share</span>
                  </button>
                </div>

                {isCommentsExpanded && (
                  <div className="space-y-3.5 pt-3.5 border-t border-slate-100 bg-slate-50/40 p-4 rounded-2xl">
                    {post.comments.length > 0 && (
                      <div className="space-y-3">
                        {post.comments.map((comment) => (
                          <div
                            id={`feed-comment-${comment.id}`}
                            key={comment.id}
                            className={`flex gap-2.5 items-start rounded-xl transition-colors ${
                              highlightedCommentId === comment.id
                                ? 'bg-indigo-50 ring-2 ring-indigo-300'
                                : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onViewProfile?.(comment.author)}
                              className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                              aria-label={`View ${comment.author.name}'s profile`}
                            >
                              <img
                                src={comment.author.avatarUrl || null}
                                alt=""
                                className="w-7 h-7 rounded-full object-cover border border-slate-100"
                              />
                            </button>
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-3 flex-1 shadow-sm">
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onViewProfile?.(comment.author)}
                                  className="truncate rounded text-left text-[10px] font-bold text-slate-950 hover:text-indigo-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                >
                                  {comment.author.name}
                                </button>
                                <div className="flex shrink-0 items-center gap-2">
                                  <span className="text-[9px] text-slate-400 font-mono">
                                    {new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                  {String(comment.author.id || comment.author._id) ===
                                    String(currentUser.id || currentUser._id) && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingComment({ postId: post.id, commentId: comment.id });
                                          setEditCommentText(comment.text);
                                          setCommentActionError('');
                                        }}
                                        className="rounded p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                                        aria-label="Edit your comment"
                                        title="Edit comment"
                                      >
                                        <Pencil size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveComment(post.id, comment.id)}
                                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                        aria-label="Delete your comment"
                                        title="Delete comment"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                              {editingComment?.commentId === comment.id ? (
                                <div className="mt-2 space-y-2">
                                  <textarea
                                    value={editCommentText}
                                    onChange={(event) => setEditCommentText(event.target.value)}
                                    rows={2}
                                    maxLength={1000}
                                    aria-label="Edit comment text"
                                    className="w-full resize-y rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-400 focus:outline-none"
                                  />
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingComment(null);
                                        setEditCommentText('');
                                        setCommentActionError('');
                                      }}
                                      className="rounded-lg px-2.5 py-1 text-[10px] font-semibold text-slate-500 hover:bg-slate-100"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveComment(post.id, comment.id)}
                                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-indigo-700"
                                    >
                                      Save
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-[10px] text-slate-600 leading-normal mt-0.5 whitespace-pre-wrap">
                                  {comment.text}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {commentActionError && (
                      <p role="alert" className="text-xs font-medium text-rose-600">
                        {commentActionError}
                      </p>
                    )}

                    <div className="flex gap-2 items-center">
                      <img
                        src={currentUser.avatarUrl || null}
                        alt={currentUser.name || 'User Avatar'}
                        className="w-7 h-7 rounded-full object-cover border border-slate-100 shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Write a comment..."
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCommentInputs((prev) => ({ ...prev, [post.id]: val }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handlePostComment(post.id);
                        }}
                        className="flex-1 text-[11px] px-3.5 py-1.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 placeholder-slate-400 shadow-inner"
                      />
                      <button
                        onClick={() => handlePostComment(post.id)}
                        className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                      >
                        <Send size={11} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center shadow-[0_1px_4px_rgba(15,23,42,0.04)] space-y-4">
            <div className="space-y-1">
              <h3 className="font-display font-bold text-slate-900 text-base">
                {activeFilter === 'All' ? 'Welcome to ConnectSphere!' : `No ${activeFilter.toLowerCase()} posts yet`}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {activeFilter === 'All'
                  ? 'Start the conversation by sharing a campus update above, or jump into a popular room below.'
                  : 'Try switching back to All posts or explore campus rooms to get started.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {activeFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setActiveFilter('All')}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  Show All Posts
                </button>
              )}
              {['#Placements', '#General', '#CSE-Notes'].map((roomTag) => (
                <button
                  key={roomTag}
                  type="button"
                  onClick={() => onNavigateTab?.('rooms')}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  {roomTag}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
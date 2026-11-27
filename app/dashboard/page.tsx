"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { clearTokens, getUserId } from "@/lib/auth";
import { CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface CommentItem {
  id: number;
  comment?: string;
  content?: string;
  body?: string;
  postId?: number;
  post_id?: number;
  userId?: number;
  user_id?: number;
  user?: { id?: number; username?: string };
  username?: string;
}

interface PostItem {
  id: number;
  title?: string;
  content?: string;
  body?: string;
  userId?: number;
  user_id?: number;
  user?: { id?: number; username?: string };
  username?: string;
  comments?: CommentItem[];
}

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // POST state (Create Post)
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // PUT state (Edit Post)
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [updatingPost, setUpdatingPost] = useState(false);

  // Comment POST & PUT states
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editCommentText, setEditCommentText] = useState("");

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  // 1. GET — Fetch all posts & comments and merge them by post_id
  const fetchPosts = async () => {
    try {
      setLoadingPosts(true);
      const [postsData, commentsData] = await Promise.all([
        apiClient<PostItem[]>(CONFIG.ENDPOINTS.POSTS, {
          method: "GET",
          requiresAuth: true,
        }),
        apiClient<CommentItem[]>(CONFIG.ENDPOINTS.COMMENTS, {
          method: "GET",
          requiresAuth: true,
        }).catch(() => []),
      ]);

      const safePosts = Array.isArray(postsData) ? postsData : [];
      const safeComments = Array.isArray(commentsData) ? commentsData : [];

      const mergedPosts = safePosts.map((post) => ({
        ...post,
        comments:
          post.comments && post.comments.length > 0
            ? post.comments
            : safeComments.filter(
                (c) => Number(c.post_id ?? c.postId) === Number(post.id)
              ),
      }));

      setPosts(mergedPosts);
    } catch (err: any) {
      setError(err.message || "Could not load posts.");
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    if (!isChecking) {
      fetchPosts();
    }
  }, [isChecking]);

  if (isChecking) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-muted-foreground">Verifying session...</p>
      </div>
    );
  }

  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  // 2. POST — Create a new post
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    setError("");

    const userId = getUserId();

    try {
      await apiClient(CONFIG.ENDPOINTS.POSTS, {
        method: "POST",
        requiresAuth: true,
        body: JSON.stringify({
          title: title.trim() || "Cozy Note",
          content: content.trim(),
          ...(userId ? { userId, user_id: userId } : {}),
        }),
      });
      setTitle("");
      setContent("");
      showToast("Post created! (POST)");
      await fetchPosts();
    } catch (err: any) {
      setError(err.message || "Failed to create post.");
    } finally {
      setSubmitting(false);
    }
  };

  // Start editing a post
  const startEditPost = (post: PostItem) => {
    setEditingPostId(post.id);
    setEditTitle(post.title || "");
    setEditContent(post.content || post.body || "");
  };

  // 3. PUT — Update an existing post
  const handleUpdatePost = async (postId: number) => {
    if (!editContent.trim()) return;
    setUpdatingPost(true);
    setError("");

    try {
      await apiClient(`${CONFIG.ENDPOINTS.POSTS}/${postId}`, {
        method: "PUT",
        requiresAuth: true,
        body: JSON.stringify({
          title: editTitle.trim() || "Cozy Note",
          content: editContent.trim(),
        }),
      });
      setEditingPostId(null);
      showToast("Post updated! (PUT)");
      await fetchPosts();
    } catch (err: any) {
      setError(err.message || "Failed to update post.");
    } finally {
      setUpdatingPost(false);
    }
  };

  // 4. DELETE — Delete a post
  const handleDeletePost = async (postId: number) => {
    setError("");
    try {
      await apiClient(`${CONFIG.ENDPOINTS.POSTS}/${postId}`, {
        method: "DELETE",
        requiresAuth: true,
      });
      showToast("Post deleted! (DELETE)");
      await fetchPosts();
    } catch (err: any) {
      setError(err.message || "Failed to delete post.");
    }
  };

  // POST — Add a comment (uses `comment` field matching backend MySQL column)
  const handleAddComment = async (postId: number) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;
    setError("");

    const userId = getUserId();

    try {
      await apiClient(CONFIG.ENDPOINTS.COMMENTS, {
        method: "POST",
        requiresAuth: true,
        body: JSON.stringify({
          postId,
          post_id: postId,
          comment: text,
          content: text,
          ...(userId ? { userId, user_id: userId } : {}),
        }),
      });
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
      showToast("Comment added! (POST)");
      await fetchPosts();
    } catch (err: any) {
      setError(err.message || "Failed to add comment.");
    }
  };

  // PUT — Update a comment
  const handleUpdateComment = async (commentId: number) => {
    if (!editCommentText.trim()) return;
    setError("");

    try {
      await apiClient(`${CONFIG.ENDPOINTS.COMMENTS}/${commentId}`, {
        method: "PUT",
        requiresAuth: true,
        body: JSON.stringify({
          comment: editCommentText.trim(),
          content: editCommentText.trim(),
        }),
      });
      setEditingCommentId(null);
      showToast("Comment updated! (PUT)");
      await fetchPosts();
    } catch (err: any) {
      setError(err.message || "Failed to update comment.");
    }
  };

  // DELETE — Delete a comment
  const handleDeleteComment = async (commentId: number) => {
    setError("");
    try {
      await apiClient(`${CONFIG.ENDPOINTS.COMMENTS}/${commentId}`, {
        method: "DELETE",
        requiresAuth: true,
      });
      showToast("Comment deleted! (DELETE)");
      await fetchPosts();
    } catch (err: any) {
      setError(err.message || "Failed to delete comment.");
    }
  };

  return (
    <div className="flex-1 p-6 md:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              MellowBoard 🧁
            </h1>
            <p className="text-sm text-muted-foreground">
              Your cozy corner for sweet notes &amp; warm chats ✨
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-full font-semibold"
              onClick={fetchPosts}
            >
              Refresh
            </Button>
            <Button
              variant="destructive"
              className="rounded-full font-semibold"
              onClick={handleLogout}
            >
              Logout
            </Button>
          </div>
        </header>

        {successMsg && (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-700">
            ✨ {successMsg}
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* POST: Create Post Card */}
        <Card className="rounded-3xl border-2 border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl font-bold">
              Share a Sweet Moment ✨
            </CardTitle>
            <CardDescription>
              Create a new post on MellowBoard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreatePost} className="space-y-3">
              <Input
                placeholder="Post title (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Input
                placeholder="What's on your mind today?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
              <Button
                type="submit"
                className="rounded-full font-bold"
                disabled={submitting}
              >
                {submitting ? "Posting..." : "Post Note 🧁"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* GET / PUT / DELETE: Posts Feed */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Cozy Bulletin Board</h2>

          {loadingPosts ? (
            <p className="text-sm text-muted-foreground">Loading posts...</p>
          ) : posts.length === 0 ? (
            <Card className="rounded-3xl border-2 border-border bg-card">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                No posts yet. Write your first cozy post above!
              </CardContent>
            </Card>
          ) : (
            posts.map((post) => (
              <Card
                key={post.id}
                className="rounded-3xl border-2 border-border bg-card shadow-sm"
              >
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-lg font-bold">
                      {post.title || `Post #${post.id}`}
                    </CardTitle>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-secondary px-3 py-0.5 text-xs font-semibold">
                        @{post.user?.username || post.username || "member"}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 rounded-full px-3 text-xs"
                        onClick={() => startEditPost(post)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="h-7 rounded-full px-3 text-xs"
                        onClick={() => handleDeletePost(post.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Inline PUT Form when editing */}
                  {editingPostId === post.id ? (
                    <div className="space-y-2 rounded-2xl bg-muted/50 p-3">
                      <Input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Edit title"
                      />
                      <Input
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        placeholder="Edit post content"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          className="rounded-full px-4 text-xs font-bold"
                          disabled={updatingPost}
                          onClick={() => handleUpdatePost(post.id)}
                        >
                          {updatingPost ? "Saving..." : "Save Changes"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="rounded-full px-3 text-xs"
                          onClick={() => setEditingPostId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed">
                      {post.content || post.body}
                    </p>
                  )}

                  {/* Comments Section */}
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Comments ({post.comments?.length || 0})
                    </p>
                    {post.comments && post.comments.length > 0 && (
                      <div className="space-y-1.5">
                        {post.comments.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between gap-2 rounded-2xl bg-muted/60 px-3 py-2 text-xs"
                          >
                            {editingCommentId === c.id ? (
                              <div className="flex flex-1 items-center gap-2">
                                <Input
                                  className="h-7 text-xs"
                                  value={editCommentText}
                                  onChange={(e) =>
                                    setEditCommentText(e.target.value)
                                  }
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  className="h-7 rounded-full px-3 text-xs"
                                  onClick={() => handleUpdateComment(c.id)}
                                >
                                  Save
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 rounded-full px-2 text-xs"
                                  onClick={() => setEditingCommentId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <>
                                <div>
                                  <span className="font-bold">
                                    @{c.user?.username || c.username || "member"}:{" "}
                                  </span>
                                  <span>
                                    {c.comment || c.content || c.body}
                                  </span>
                                </div>
                                <div className="flex shrink-0 gap-1">
                                  <button
                                    type="button"
                                    className="rounded-full px-2 py-0.5 text-[11px] font-medium hover:bg-background"
                                    onClick={() => {
                                      setEditingCommentId(c.id);
                                      setEditCommentText(
                                        c.comment || c.content || c.body || ""
                                      );
                                    }}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="rounded-full px-2 py-0.5 text-[11px] font-medium text-red-600 hover:bg-background"
                                    onClick={() => handleDeleteComment(c.id)}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <Input
                        placeholder="Write a sweet comment..."
                        className="h-9 text-xs"
                        value={commentInputs[post.id] || ""}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="rounded-full px-4 text-xs font-bold"
                        onClick={() => handleAddComment(post.id)}
                      >
                        Reply
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
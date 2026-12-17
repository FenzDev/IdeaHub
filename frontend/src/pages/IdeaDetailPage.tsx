import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Loading } from '../components/ui/Loading';
import { Notice } from '../components/ui/Notice';
import { useCurrentUser } from '../features/auth/hooks';
import {
  addComment,
  castVote,
  editComment,
  getIdea,
} from '../features/ideas/api';
import { ApiError } from '../lib/api-client';
import { formatTimeAgo } from '@/utils/date';
import { ArrowBigUp } from 'lucide-react';

export function IdeaDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const { data: user } = useCurrentUser();
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState('');
  const [editText, setEditText] = useState('');
  const ideaQuery = useQuery({
    queryKey: ['ideas', 'detail', id, user?.id],
    queryFn: () => getIdea(id),
    enabled: Boolean(id),
  });
  const vote = useMutation({
    mutationFn: (next: boolean) => castVote(id, next),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['ideas', 'detail', id] }),
        client.invalidateQueries({ queryKey: ['ideas', 'feed'] }),
        client.invalidateQueries({ queryKey: ['my-ideas'] }),
      ]),
    onError: (reason) =>
      setError(
        reason instanceof ApiError
          ? reason.message
          : 'Your vote could not be saved.',
      ),
  });
  const comment = useMutation({
    mutationFn: (text: string) => addComment(id, text),
    onSuccess: async () => {
      setContent('');
      setError('');
      await Promise.all([
        client.invalidateQueries({ queryKey: ['ideas', 'detail', id] }),
        client.invalidateQueries({ queryKey: ['ideas', 'feed'] }),
        client.invalidateQueries({ queryKey: ['my-ideas'] }),
      ]);
    },
    onError: (reason) =>
      setError(
        reason instanceof ApiError
          ? reason.message
          : 'Your comment could not be posted.',
      ),
  });
  const updateComment = useMutation({
    mutationFn: (input: { commentId: string; content: string }) =>
      editComment(id, input.commentId, input.content),
    onSuccess: async () => {
      setEditingId('');
      setEditText('');
      setError('');
      await client.invalidateQueries({ queryKey: ['ideas', 'detail', id] });
    },
    onError: (reason) =>
      setError(
        reason instanceof ApiError
          ? reason.message
          : 'Your comment could not be updated.',
      ),
  });

  if (ideaQuery.isLoading) return <Loading />;
  if (ideaQuery.isError || !ideaQuery.data) {
    return (
      <section className="wrap max-w-3xl py-14">
        <Notice>
          This idea isn’t available. It may still be awaiting review.
        </Notice>
        <Link className="mt-4 inline-block font-bold text-accent" to="/">
          ← Back to ideas
        </Link>
      </section>
    );
  }
  const idea = ideaQuery.data;
  const isAuthor =
    user && typeof idea.userId !== 'string' && user.id === idea.userId.id;

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    await comment.mutateAsync(content);
  }

  function requireMember(action: () => void) {
    if (!user) {
      navigate('/login');
      return;
    }
    action();
  }

  return (
    <article className="wrap max-w-4xl py-10 sm:py-14">
      <Link to="/" className="text-sm font-bold text-muted hover:text-accent">
        ← Explore ideas
      </Link>
      <div className="mt-7 border border-line bg-surface p-5 sm:p-9">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow">{idea.category}</span>
          {idea.isFeatured && (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              Featured
            </span>
          )}
        </div>
        <h1 className="mt-3 max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-5xl">
          {idea.title}
        </h1>
        <p className="mt-3 text-sm text-muted">
          Proposed by{' '}
          <strong className="text-ink">
            {typeof idea.userId === 'string'
              ? 'Community member'
              : idea.userId.fullName}
          </strong>
          {idea.publishedAt && (
            <> · published {new Date(idea.publishedAt).toLocaleDateString()}</>
          )}
        </p>
        <p className="mt-7 whitespace-pre-line text-base leading-8 text-ink/85">
          {idea.description}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <button
            className={`btn ${idea.votedByMe ? 'btn-primary' : 'btn-ghost'}`}
            disabled={vote.isPending || user?.role === 'admin'}
            aria-label={idea.votedByMe ? 'Remove your vote' : 'Vote for this idea'}
            title={idea.votedByMe ? 'Click to remove your vote' : undefined}
            onClick={() => requireMember(() => vote.mutate(!idea.votedByMe))}
          >
            <ArrowBigUp className="inline size-4" />
            {idea.votedByMe ? 'Voted' : 'Vote'} <span>{idea.voteCount}</span>
          </button>
          <span className="text-sm text-muted">
            {idea.commentCount}{' '}
            {idea.commentCount === 1 ? 'comment' : 'comments'}
          </span>
          {isAuthor && (
            <Link
              className="text-sm font-bold text-accent hover:underline"
              to={`/ideas/${idea._id}/edit`}
            >
              Edit idea
            </Link>
          )}
        </div>
        {user?.role === 'admin' && (
          <p className="mt-3 text-xs text-muted">
            Admin accounts can moderate ideas but cannot add member votes.
          </p>
        )}
      </div>

      <section className="mt-10">
        <p className="eyebrow mb-2">Keep it constructive</p>
        <h2 className="text-2xl font-black">Discussion</h2>
        {user && user.role === 'member' ? (
          <form
            className="mt-5 border border-line bg-surface p-4 sm:p-5"
            onSubmit={(event) => void submitComment(event)}
          >
            <label className="block text-sm font-bold" htmlFor="comment">
              Add to the conversation
            </label>
            <textarea
              id="comment"
              className="field mt-2 min-h-24"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={2000}
              required
              placeholder="Share a thought, question, or word of encouragement…"
            />
            <div className="mt-3 flex items-center justify-between gap-4">
              <span className="text-xs text-muted">{content.length}/2,000</span>
              <button
                className="btn btn-primary px-4 py-2"
                disabled={comment.isPending || !content.trim()}
              >
                {comment.isPending ? 'Posting…' : 'Post comment'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 border border-line bg-surface p-5 text-sm text-muted">
            <Link className="font-bold text-accent" to="/login">
              Log in
            </Link>{' '}
            as a member to vote and join the discussion.
          </div>
        )}
        {error && (
          <div className="mt-4">
            <Notice>{error}</Notice>
          </div>
        )}
        <div className="mt-5 divide-y divide-line border-y border-line">
          {idea.comments.map((item) => {
            const canEdit =
              user?.role === 'member' && user.id === item.userId.id;
            return (
              <div className="flex gap-3 py-5" key={item._id}>
                <div className="grid size-9 shrink-0 place-items-center rounded-full bg-page text-sm font-black">
                  {item.userId.fullName.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm">{item.userId.fullName}</strong>
                    <span className="text-xs text-muted">
                      @{item.userId.username} ·{' '}
                      {formatTimeAgo(new Date(item.createdAt))}
                    </span>
                  </div>
                  {editingId === item._id ? (
                    <form
                      className="mt-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        updateComment.mutate({
                          commentId: item._id,
                          content: editText,
                        });
                      }}
                    >
                      <textarea
                        className="field min-h-20"
                        maxLength={2000}
                        value={editText}
                        onChange={(event) => setEditText(event.target.value)}
                        required
                      />
                      <div className="mt-2 flex gap-2">
                        <button
                          className="btn btn-primary px-3 py-2"
                          disabled={updateComment.isPending || !editText.trim()}
                        >
                          Save edit
                        </button>
                        <button
                          className="btn btn-ghost px-3 py-2"
                          type="button"
                          onClick={() => setEditingId('')}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink/80">
                      {item.content}
                    </p>
                  )}
                  {canEdit && editingId !== item._id && (
                    <button
                      className="mt-2 mr-4 text-xs font-bold text-accent hover:underline"
                      onClick={() => {
                        setEditingId(item._id);
                        setEditText(item.content);
                      }}
                    >
                      Edit
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {idea.comments.length === 0 && (
            <p className="py-8 text-center text-sm text-muted">
              No comments yet. Start the conversation.
            </p>
          )}
        </div>
      </section>
    </article>
  );
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { Loading } from "../components/ui/Loading";
import { Notice } from "../components/ui/Notice";
import { useCurrentUser } from "../features/auth/hooks";
import {
  createIdea,
  expandIdeaDraft,
  getMyIdea,
  type IdeaSuggestion,
  updateIdea,
} from "../features/ideas/api";
import { ideaCategories, type IdeaCategory, type IdeaInput } from "../features/ideas/types";
import { ApiError } from "../lib/api-client";

export function IdeaFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { data: user, isLoading: authLoading } = useCurrentUser();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [values, setValues] = useState<IdeaInput>({
    title: "",
    description: "",
    category: "Community",
  });
  const [error, setError] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiSuggestion, setAiSuggestion] = useState<IdeaSuggestion | null>(null);
  const [aiRemaining, setAiRemaining] = useState<number | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [promptDialogOpen, setPromptDialogOpen] = useState(false);
  const draftRevision = useRef(0);
  const promptDialog = useRef<HTMLDialogElement>(null);
  const ideaQuery = useQuery({
    queryKey: ["ideas", "mine", id],
    queryFn: () => getMyIdea(id!),
    enabled: Boolean(id && user?.role === "member"),
  });
  const mutation = useMutation({
    mutationFn: (input: IdeaInput) => editing ? updateIdea(id!, input) : createIdea(input),
    onSuccess: async (idea) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["ideas"] }),
        client.invalidateQueries({ queryKey: ["my-ideas"] }),
      ]);
      navigate(editing ? `/ideas/${idea._id}` : "/my-ideas", {
        state: { submitted: !editing },
      });
    },
  });
  const expansion = useMutation({
    mutationFn: ({ draft, prompt }: { draft: IdeaInput; prompt: string; revision: number }) =>
      expandIdeaDraft({ ...draft, prompt }),
    onSuccess: (result, request) => {
      setAiRemaining(result.remaining);
      if (request.revision === draftRevision.current) {
        setAiSuggestion(result.suggestion);
        setAiError("");
        setPromptDialogOpen(false);
      }
    },
    onError: (reason, request) => {
      if (request.revision === draftRevision.current) {
        setAiError(reason instanceof ApiError ? reason.message : "The AI suggestion could not be generated.");
      }
    },
  });

  function updateValues(next: Partial<IdeaInput>) {
    draftRevision.current += 1;
    setValues((current) => ({ ...current, ...next }));
    setAiSuggestion(null);
    setAiError("");
  }

  function generateSuggestion() {
    setAiSuggestion(null);
    setAiError("");
    expansion.mutate({
      draft: { ...values },
      prompt: aiPrompt.trim(),
      revision: draftRevision.current,
    });
  }

  useEffect(() => {
    const dialog = promptDialog.current;
    if (!dialog) return;
    if (promptDialogOpen && !dialog.open) dialog.showModal();
    if (!promptDialogOpen && dialog.open) dialog.close();
  }, [promptDialogOpen]);

  useEffect(() => {
    if (ideaQuery.data) {
      setValues({
        title: ideaQuery.data.title,
        description: ideaQuery.data.description,
        category: ideaQuery.data.category,
      });
      draftRevision.current += 1;
    }
  }, [ideaQuery.data]);

  if (authLoading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "member") return <Navigate to="/" replace />;
  if (editing && ideaQuery.isLoading) return <Loading />;
  if (editing && ideaQuery.isError) return <section className="wrap py-14"><Notice>You can’t edit this idea, or it no longer exists.</Notice></section>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await mutation.mutateAsync(values);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "The idea could not be saved.");
    }
  }

  return (
    <section className="wrap max-w-3xl py-10 sm:py-14">
      <Link to={editing ? `/ideas/${id}` : "/"} className="text-sm font-bold text-muted hover:text-accent">← Back</Link>
      <p className="eyebrow mb-2 mt-7">{editing ? "Give your proposal another go" : "Put your idea out there"}</p>
      <h1 className="text-4xl font-black tracking-tight">{editing ? "Edit your idea" : "Propose an idea"}</h1>
      {!editing && <Notice tone="info">Your proposal goes to the review queue and stays private until it’s approved.</Notice>}
      <form className="mt-7 space-y-5 border border-line bg-surface p-5 sm:p-8" onSubmit={(event) => void submit(event)}>
        <label className="block text-sm font-bold">Idea title
          <input className="field mt-2" value={values.title} onChange={(event) => updateValues({ title: event.target.value })} minLength={5} maxLength={120} required placeholder="A clear, memorable name" />
          <span className="mt-1 block text-xs font-normal text-muted">5–120 characters</span>
        </label>
        <label className="block text-sm font-bold">Category
          <select className="field mt-2" value={values.category} onChange={(event) => updateValues({ category: event.target.value as IdeaCategory })}>
            {ideaCategories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className="block text-sm font-bold" htmlFor="idea-description">Tell us more
          <textarea
            id="idea-description"
            className="field mt-2 min-h-44 resize-y"
            value={values.description}
            onChange={(event) => updateValues({ description: event.target.value })}
            minLength={20}
            maxLength={5000}
            required
            placeholder="What is the idea? Who could it help? What might it take to get started?"
          />
          <span className="mt-1 block text-xs font-normal text-muted">20–5,000 characters · {values.description.length}/5,000</span>
        </label>
        <div className="-mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            {aiRemaining === 0
              ? "You’ve used all 10 AI generations for today. Your quota resets at midnight UTC."
              : `Your prompt and current form values are sent to the configured AI provider only when you generate. ${aiRemaining === null ? "Up to 10 successful generations per UTC day." : `${aiRemaining} of 10 generations remaining today.`}`}
          </p>
          <button
            type="button"
            className="inline-flex w-fit items-center gap-2 whitespace-nowrap rounded px-2 py-1 text-xs leading-5 font-semibold text-muted transition-colors hover:bg-page hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60"
            disabled={expansion.isPending || aiRemaining === 0}
            onClick={() => {
              setAiError("");
              setPromptDialogOpen(true);
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m19 14 .9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9L19 14Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m5 3 .6 1.4L7 5l-1.4.6L5 7l-.6-1.4L3 5l1.4-.6L5 3Z" />
            </svg>
            {aiRemaining === 0 ? "Daily AI limit reached" : "Generate with AI"}
          </button>
        </div>
        {aiError && <Notice>{aiError}</Notice>}
        {aiSuggestion && (
          <section className="space-y-3 border border-line bg-surface p-4" aria-label="AI-generated suggestion">
            <h2 className="text-sm font-bold">AI-generated suggestion</h2>
            <p className="text-sm"><strong>Title:</strong> {aiSuggestion.title}</p>
            <p className="text-sm"><strong>Category:</strong> {aiSuggestion.category}</p>
            <p className="whitespace-pre-wrap text-sm"><strong>Description:</strong> {aiSuggestion.description}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  updateValues(aiSuggestion);
                  setAiSuggestion(null);
                }}
              >
                Use this idea
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setAiSuggestion(null)}>
                Dismiss
              </button>
            </div>
          </section>
        )}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-primary" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : editing ? "Save and resubmit" : "Submit for review"}</button>
      </form>
      <dialog
        ref={promptDialog}
        aria-labelledby="ai-prompt-title"
        className="fixed left-1/2 top-1/2 m-0 max-h-[90vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 border border-line bg-surface p-0 shadow-xl backdrop:bg-black/60"
        onCancel={(event) => {
          event.preventDefault();
          if (!expansion.isPending) setPromptDialogOpen(false);
        }}
        onClose={() => setPromptDialogOpen(false)}
      >
        <div className="space-y-4 p-5 sm:p-7">
          <div>
            <p className="eyebrow mb-2">AI idea assistant</p>
            <h2 id="ai-prompt-title" className="text-2xl font-black">What should we create?</h2>
          </div>
          <label htmlFor="ai-prompt" className="block text-sm font-bold">
            Your prompt
            <textarea
              id="ai-prompt"
              className="field mt-2 min-h-36 resize-y"
              value={aiPrompt}
              onChange={(event) => {
                setAiPrompt(event.target.value);
                setAiError("");
              }}
              maxLength={2000}
              autoFocus
              placeholder="Describe the idea, who it helps, any constraints, or the tone you want."
            />
            <span className="mt-1 block text-xs font-normal text-muted">{aiPrompt.length}/2,000 characters</span>
          </label>
          <p className="text-xs text-muted">
            The prompt and your current title, category, and description are sent to the configured AI provider. The result will include all three fields for you to review.
          </p>
          {aiError && <Notice>{aiError}</Notice>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={expansion.isPending}
              onClick={() => setPromptDialogOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={expansion.isPending || aiPrompt.trim().length < 3 || aiRemaining === 0}
              onClick={generateSuggestion}
            >
              {expansion.isPending ? "Generating…" : "Generate idea"}
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}

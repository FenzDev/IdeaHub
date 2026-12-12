import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { Loading } from "../components/ui/Loading";
import { Notice } from "../components/ui/Notice";
import { useCurrentUser } from "../features/auth/hooks";
import { createIdea, getMyIdea, updateIdea } from "../features/ideas/api";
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

  useEffect(() => {
    if (ideaQuery.data) {
      setValues({
        title: ideaQuery.data.title,
        description: ideaQuery.data.description,
        category: ideaQuery.data.category,
      });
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
          <input className="field mt-2" value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} minLength={5} maxLength={120} required placeholder="A clear, memorable name" />
          <span className="mt-1 block text-xs font-normal text-muted">5–120 characters</span>
        </label>
        <label className="block text-sm font-bold">Category
          <select className="field mt-2" value={values.category} onChange={(event) => setValues({ ...values, category: event.target.value as IdeaCategory })}>
            {ideaCategories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className="block text-sm font-bold">Tell us more
          <textarea className="field mt-2 min-h-44 resize-y" value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} minLength={20} maxLength={5000} required placeholder="What is the idea? Who could it help? What might it take to get started?" />
          <span className="mt-1 block text-xs font-normal text-muted">20–5,000 characters · {values.description.length}/5,000</span>
        </label>
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-primary" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : editing ? "Save and resubmit" : "Submit for review"}</button>
      </form>
    </section>
  );
}

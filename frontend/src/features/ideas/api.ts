import { api } from "../../lib/api-client";
import type { Comment, Idea, IdeaCategory, IdeaDetail, IdeaInput, IdeaList } from "./types";

export interface IdeaSuggestion {
  title: string;
  category: IdeaCategory;
  description: string;
}

export interface IdeaExpansionResult {
  suggestion: IdeaSuggestion;
  remaining: number;
  limit: number;
  resetsAt: string;
}

export interface IdeaExpansionInput extends IdeaInput {
  prompt: string;
}

export interface FeedFilters {
  q: string;
  category: string;
  sort: "recent" | "popular";
  page: number;
}

export async function getIdeas(filters: FeedFilters): Promise<IdeaList> {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.category) query.set("category", filters.category);
  query.set("sort", filters.sort);
  query.set("page", String(filters.page));
  const result = await api<IdeaList>(`/ideas?${query.toString()}`);
  return result;
}

export async function getIdea(id: string): Promise<IdeaDetail> {
  const result = await api<{ idea: IdeaDetail }>(`/ideas/${id}`);
  return result.idea;
}

export async function getMyIdeas(): Promise<Idea[]> {
  const result = await api<{ ideas: Idea[] }>("/ideas/mine");
  return result.ideas;
}

export async function getMyIdea(id: string): Promise<Idea> {
  const result = await api<{ idea: Idea }>(`/ideas/mine/${id}`);
  return result.idea;
}

export async function createIdea(input: IdeaInput): Promise<Idea> {
  const result = await api<{ idea: Idea }>("/ideas", { method: "POST", body: input });
  return result.idea;
}

export async function expandIdeaDraft(input: IdeaExpansionInput): Promise<IdeaExpansionResult> {
  return api<IdeaExpansionResult>("/ideas/expand", { method: "POST", body: input });
}

export async function updateIdea(id: string, input: IdeaInput): Promise<Idea> {
  const result = await api<{ idea: Idea }>(`/ideas/${id}`, {
    method: "PUT",
    body: input,
  });
  return result.idea;
}

export function withdrawIdea(id: string): Promise<void> {
  return api(`/ideas/${id}`, { method: "DELETE" });
}

export function castVote(id: string, vote: boolean): Promise<{ voted: boolean }> {
  return api(`/ideas/${id}/vote`, { method: "PUT", body: { vote } });
}

export async function addComment(id: string, content: string): Promise<Comment> {
  const result = await api<{ comment: Comment }>(`/ideas/${id}/comments`, {
    method: "POST",
    body: { content },
  });
  return result.comment;
}

export function removeComment(ideaId: string, commentId: string): Promise<void> {
  return api(`/ideas/${ideaId}/comments/${commentId}`, { method: "DELETE" });
}

export async function editComment(
  ideaId: string,
  commentId: string,
  content: string,
): Promise<Comment> {
  const result = await api<{ comment: Comment }>(`/ideas/${ideaId}/comments/${commentId}`, {
    method: "PUT",
    body: { content },
  });
  return result.comment;
}

export async function getPendingIdeas(): Promise<Idea[]> {
  const result = await api<{ ideas: Idea[] }>("/ideas/admin/pending");
  return result.ideas;
}

export async function getPublishedIdeas(): Promise<Idea[]> {
  const result = await api<{ ideas: Idea[] }>("/ideas/admin/published");
  return result.ideas;
}

export async function reviewIdea(
  id: string,
  input: { status: "approved" } | { status: "rejected"; rejectionReason: string },
): Promise<Idea> {
  const result = await api<{ idea: Idea }>(`/ideas/${id}/review`, {
    method: "PUT",
    body: input,
  });
  return result.idea;
}

export function setFeatured(id: string, isFeatured: boolean): Promise<Idea> {
  return api(`/ideas/${id}/featured`, {
    method: "PUT",
    body: { isFeatured },
  });
}

export function archiveIdea(id: string): Promise<Idea> {
  return api(`/ideas/${id}/archive`, { method: "PUT" });
}

export async function unpublishIdea(id: string): Promise<Idea> {
  const result = await api<{ idea: Idea }>(`/ideas/${id}/unpublish`, { method: "PUT" });
  return result.idea;
}

export async function getRecentComments(): Promise<Comment[]> {
  const result = await api<{ comments: Comment[] }>("/ideas/admin/comments");
  return result.comments;
}

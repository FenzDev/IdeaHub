import type { User } from "../auth/types";

export const ideaCategories = [
  "Events",
  "Workshops",
  "Technology",
  "Community",
  "Other",
] as const;

export type IdeaCategory = (typeof ideaCategories)[number];
export type IdeaStatus = "pending" | "approved" | "rejected" | "archived";

export interface Idea {
  _id: string;
  title: string;
  description: string;
  category: IdeaCategory;
  status: IdeaStatus;
  isFeatured: boolean;
  rejectionReason: string;
  userId: User | string;
  createdAt: string;
  publishedAt?: string;
  voteCount: number;
  commentCount: number;
  votedByMe?: boolean;
}

export interface IdeaDetail extends Idea {
  comments: Comment[];
}

export interface Comment {
  _id: string;
  content: string;
  ideaId: Idea | string;
  userId: User;
  createdAt: string;
}

export interface IdeaInput {
  title: string;
  description: string;
  category: IdeaCategory;
}

export interface IdeaList {
  items: Idea[];
  total: number;
  page: number;
  pages: number;
}

import { Types } from "mongoose";
import { Comment } from "./comment.model.js";
import { Idea, type IdeaCategory, type IdeaStatus } from "./idea.model.js";
import { Vote } from "./vote.model.js";

export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

function assertId(id: string): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new DomainError("INVALID_ID", "Invalid resource ID", 400);
  }
}

async function findIdea(id: string) {
  assertId(id);
  const idea = await Idea.findById(id);
  if (!idea) throw new DomainError("IDEA_NOT_FOUND", "Idea not found", 404);
  return idea;
}

function assertPublished(status: IdeaStatus): void {
  if (status !== "approved") {
    throw new DomainError("IDEA_NOT_PUBLISHED", "This idea is not available for discussion", 404);
  }
}

export async function listPublicIdeas(options: {
  q?: string;
  category?: string;
  sort?: string;
  page: number;
  limit: number;
  userId?: string;
}) {
  const filter: Record<string, unknown> = { status: "approved" };
  if (options.category) filter.category = options.category;
  if (options.q) {
    const escaped = options.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
    ];
  }
  const [ideas, total] = await Promise.all([
    Idea.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: "votes",
          let: { ideaId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$ideaId", "$$ideaId"] } } },
            { $count: "count" },
          ],
          as: "voteData",
        },
      },
      {
        $lookup: {
          from: "comments",
          let: { ideaId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$ideaId", "$$ideaId"] } } },
            { $count: "count" },
          ],
          as: "commentData",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          pipeline: [{ $project: { username: 1, fullName: 1, avatarUrl: 1 } }],
          as: "author",
        },
      },
      {
        $addFields: {
          voteCount: { $ifNull: [{ $arrayElemAt: ["$voteData.count", 0] }, 0] },
          commentCount: { $ifNull: [{ $arrayElemAt: ["$commentData.count", 0] }, 0] },
          userId: { $ifNull: [{ $arrayElemAt: ["$author", 0] }, "$userId"] },
        },
      },
      {
        $sort:
          options.sort === "popular"
            ? { isFeatured: -1, voteCount: -1, publishedAt: -1 }
            : { isFeatured: -1, publishedAt: -1 },
      },
      { $skip: (options.page - 1) * options.limit },
      { $limit: options.limit },
      { $project: { voteData: 0, commentData: 0, author: 0 } },
    ]),
    Idea.countDocuments(filter),
  ]);
  const votes = options.userId && ideas.length > 0
    ? await Vote.find({
        userId: options.userId,
        ideaId: { $in: ideas.map((idea) => idea._id) },
      }).select("ideaId").lean()
    : [];
  const votedIdeaIds = new Set(votes.map((vote) => String(vote.ideaId)));
  return {
    items: ideas.map((idea) => ({
      ...idea,
      votedByMe: votedIdeaIds.has(String(idea._id)),
    })),
    total,
    page: options.page,
    pages: Math.ceil(total / options.limit),
  };
}

export async function getPublicIdea(id: string, userId?: string) {
  const idea = await findIdea(id);
  assertPublished(idea.status);
  const [populated, voteCount, commentCount, userVote, comments] = await Promise.all([
    Idea.findById(id).populate("userId", "username fullName avatarUrl").lean(),
    Vote.countDocuments({ ideaId: id }),
    Comment.countDocuments({ ideaId: id }),
    userId ? Vote.exists({ ideaId: id, userId }) : Promise.resolve(null),
    Comment.find({ ideaId: id })
      .sort({ createdAt: 1 })
      .populate("userId", "username fullName avatarUrl")
      .lean(),
  ]);
  return { ...populated, voteCount, commentCount, votedByMe: Boolean(userVote), comments };
}

export async function listMyIdeas(userId: string) {
  const ideas = await Idea.find({ userId }).sort({ updatedAt: -1 }).lean();
  const ids = ideas.map((idea) => idea._id);
  const [votes, comments] = await Promise.all([
    Vote.aggregate([{ $match: { ideaId: { $in: ids } } }, { $group: { _id: "$ideaId", count: { $sum: 1 } } }]),
    Comment.aggregate([{ $match: { ideaId: { $in: ids } } }, { $group: { _id: "$ideaId", count: { $sum: 1 } } }]),
  ]);
  const voteCounts = new Map(votes.map((row) => [String(row._id), row.count]));
  const commentCounts = new Map(comments.map((row) => [String(row._id), row.count]));
  return ideas.map((idea) => ({
    ...idea,
    voteCount: voteCounts.get(String(idea._id)) ?? 0,
    commentCount: commentCounts.get(String(idea._id)) ?? 0,
  }));
}

export async function getMyIdea(id: string, userId: string) {
  const idea = await findIdea(id);
  if (String(idea.userId) !== userId) {
    throw new DomainError("FORBIDDEN", "You can only view your own ideas", 403);
  }
  const [voteCount, commentCount] = await Promise.all([
    Vote.countDocuments({ ideaId: id }),
    Comment.countDocuments({ ideaId: id }),
  ]);
  return { ...idea.toObject(), voteCount, commentCount };
}

export async function createIdea(
  userId: string,
  data: { title: string; description: string; category: IdeaCategory },
) {
  return Idea.create({ ...data, userId, status: "pending" });
}

export async function updateOwnIdea(
  id: string,
  userId: string,
  data: { title: string; description: string; category: IdeaCategory },
) {
  const idea = await findIdea(id);
  if (String(idea.userId) !== userId) {
    throw new DomainError("FORBIDDEN", "You can only edit your own ideas", 403);
  }
  if (idea.status === "archived") {
    throw new DomainError("IDEA_ARCHIVED", "Archived ideas cannot be edited", 409);
  }
  idea.set({
    ...data,
    status: "pending",
    isFeatured: false,
    rejectionReason: "",
    publishedAt: undefined,
  });
  await idea.save();
  return idea;
}

export async function withdrawOwnIdea(id: string, userId: string): Promise<void> {
  const idea = await findIdea(id);
  if (String(idea.userId) !== userId) {
    throw new DomainError("FORBIDDEN", "You can only withdraw your own ideas", 403);
  }
  if (idea.status === "archived") {
    throw new DomainError("IDEA_ARCHIVED", "Archived ideas cannot be withdrawn", 409);
  }
  await Promise.all([
    Vote.deleteMany({ ideaId: id }),
    Comment.deleteMany({ ideaId: id }),
    idea.deleteOne(),
  ]);
}

export async function voteOnIdea(id: string, userId: string, vote: boolean): Promise<void> {
  const idea = await findIdea(id);
  assertPublished(idea.status);
  if (vote) {
    try {
      await Vote.updateOne(
        { ideaId: id, userId },
        { $setOnInsert: { ideaId: id, userId } },
        { upsert: true },
      );
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === 11000
      ) {
        return;
      }
      throw error;
    }
  } else {
    await Vote.deleteOne({ ideaId: id, userId });
  }
}

export async function addComment(id: string, userId: string, content: string) {
  const idea = await findIdea(id);
  assertPublished(idea.status);
  const comment = await Comment.create({ ideaId: id, userId, content });
  return comment.populate("userId", "username fullName avatarUrl");
}

export async function deleteComment(
  commentId: string,
  userId: string,
  isAdmin: boolean,
): Promise<void> {
  assertId(commentId);
  const comment = await Comment.findById(commentId);
  if (!comment) throw new DomainError("COMMENT_NOT_FOUND", "Comment not found", 404);
  if (!isAdmin && String(comment.userId) !== userId) {
    throw new DomainError("FORBIDDEN", "You can only delete your own comments", 403);
  }
  await comment.deleteOne();
}

export async function updateComment(
  commentId: string,
  userId: string,
  content: string,
) {
  assertId(commentId);
  const comment = await Comment.findById(commentId);
  if (!comment) throw new DomainError("COMMENT_NOT_FOUND", "Comment not found", 404);
  if (String(comment.userId) !== userId) {
    throw new DomainError("FORBIDDEN", "You can only edit your own comments", 403);
  }
  const idea = await findIdea(String(comment.ideaId));
  assertPublished(idea.status);
  comment.content = content;
  await comment.save();
  return comment.populate("userId", "username fullName avatarUrl");
}

export async function listPendingIdeas() {
  return Idea.find({ status: "pending" })
    .sort({ createdAt: 1 })
    .populate("userId", "username fullName avatarUrl")
    .lean();
}

export async function listPublishedIdeas() {
  const ideas = await Idea.find({ status: "approved" })
    .sort({ isFeatured: -1, publishedAt: -1 })
    .populate("userId", "username fullName avatarUrl")
    .lean();
  const ids = ideas.map((idea) => idea._id);
  const [votes, comments] = await Promise.all([
    Vote.aggregate([{ $match: { ideaId: { $in: ids } } }, { $group: { _id: "$ideaId", count: { $sum: 1 } } }]),
    Comment.aggregate([{ $match: { ideaId: { $in: ids } } }, { $group: { _id: "$ideaId", count: { $sum: 1 } } }]),
  ]);
  const voteCounts = new Map(votes.map((row) => [String(row._id), row.count]));
  const commentCounts = new Map(comments.map((row) => [String(row._id), row.count]));
  return ideas.map((idea) => ({
    ...idea,
    voteCount: voteCounts.get(String(idea._id)) ?? 0,
    commentCount: commentCounts.get(String(idea._id)) ?? 0,
  }));
}

export async function reviewIdea(
  id: string,
  status: "approved" | "rejected",
  rejectionReason = "",
) {
  const idea = await findIdea(id);
  if (idea.status === "archived") {
    throw new DomainError("IDEA_ARCHIVED", "Archived ideas cannot be reviewed", 409);
  }
  idea.status = status;
  idea.rejectionReason = status === "rejected" ? rejectionReason : "";
  idea.isFeatured = status === "approved" ? idea.isFeatured : false;
  idea.publishedAt = status === "approved" ? new Date() : undefined;
  await idea.save();
  return idea;
}

export async function setFeatured(id: string, isFeatured: boolean) {
  const idea = await findIdea(id);
  if (idea.status !== "approved") {
    throw new DomainError("IDEA_NOT_APPROVED", "Only approved ideas can be featured", 409);
  }
  idea.isFeatured = isFeatured;
  await idea.save();
  return idea;
}

export async function archiveIdea(id: string) {
  const idea = await findIdea(id);
  idea.status = "archived";
  idea.isFeatured = false;
  await idea.save();
  return idea;
}

export async function unpublishIdea(id: string) {
  const idea = await findIdea(id);
  if (idea.status !== "approved") {
    throw new DomainError("IDEA_NOT_APPROVED", "Only published ideas can be unpublished", 409);
  }
  idea.status = "pending";
  idea.isFeatured = false;
  idea.publishedAt = undefined;
  await idea.save();
  return idea;
}

export async function listRecentComments() {
  return Comment.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("userId", "username fullName")
    .populate("ideaId", "title");
}

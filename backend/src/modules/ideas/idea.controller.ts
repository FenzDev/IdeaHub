import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { IDEA_CATEGORIES } from "./idea.model.js";
import {
  commentSchema,
  ideaExpansionSchema,
  ideaInputSchema,
  reviewSchema,
} from "./idea.validation.js";
import { DomainError } from "./idea.service.js";
import * as ideas from "./idea.service.js";
import { expandIdeaDraft } from "./ai-assistant.service.js";

function sendError(res: Response, error: unknown): boolean {
  if (error instanceof DomainError) {
    res.status(error.status).json({
      success: false,
      error: { code: error.code, message: error.message },
    });
    return true;
  }
  return false;
}

function invalid(res: Response, message: string): void {
  res.status(400).json({
    success: false,
    error: { code: "VALIDATION_ERROR", message },
  });
}

function routeParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value === "string") return value;
  return Array.isArray(value) ? value[0] ?? "" : "";
}

export async function listPublic(req: Request, res: Response, next: NextFunction) {
  const query = z.object({
    q: z.string().trim().max(100).optional(),
    category: z.enum(IDEA_CATEGORIES).optional(),
    sort: z.enum(["recent", "popular"]).default("recent"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  }).safeParse(req.query);
  if (!query.success) {
    invalid(res, query.error.issues[0]?.message ?? "Invalid feed filters");
    return;
  }
  try {
    res.json({
      success: true,
      data: await ideas.listPublicIdeas({ ...query.data, userId: req.user?.id }),
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublic(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({
      success: true,
      data: { idea: await ideas.getPublicIdea(routeParam(req, "id"), req.user?.id) },
    });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function listMine(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ success: true, data: { ideas: await ideas.listMyIdeas(req.user!.id) } });
  } catch (error) {
    next(error);
  }
}

export async function getMine(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({
      success: true,
      data: { idea: await ideas.getMyIdea(routeParam(req, "id"), req.user!.id) },
    });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  const input = ideaInputSchema.safeParse(req.body);
  if (!input.success) {
    invalid(res, input.error.issues[0]?.message ?? "Invalid idea");
    return;
  }
  try {
    const idea = await ideas.createIdea(req.user!.id, input.data);
    res.status(201).json({ success: true, data: { idea } });
  } catch (error) {
    next(error);
  }
}

export async function expandDraft(req: Request, res: Response, next: NextFunction) {
  const input = ideaExpansionSchema.safeParse(req.body);
  if (!input.success) {
    invalid(res, input.error.issues[0]?.message ?? "Invalid idea draft");
    return;
  }
  try {
    const result = await expandIdeaDraft(req.user!.id, input.data);
    res.json({ success: true, data: result });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function updateMine(req: Request, res: Response, next: NextFunction) {
  const input = ideaInputSchema.safeParse(req.body);
  if (!input.success) {
    invalid(res, input.error.issues[0]?.message ?? "Invalid idea");
    return;
  }
  try {
    const idea = await ideas.updateOwnIdea(routeParam(req, "id"), req.user!.id, input.data);
    res.json({ success: true, data: { idea } });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function withdrawMine(req: Request, res: Response, next: NextFunction) {
  try {
    await ideas.withdrawOwnIdea(routeParam(req, "id"), req.user!.id);
    res.status(204).end();
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function vote(req: Request, res: Response, next: NextFunction) {
  const input = z.object({ vote: z.boolean() }).safeParse(req.body);
  if (!input.success) {
    invalid(res, input.error.issues[0]?.message ?? "Invalid vote");
    return;
  }
  try {
    await ideas.voteOnIdea(routeParam(req, "id"), req.user!.id, input.data.vote);
    res.json({ success: true, data: { voted: input.data.vote } });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function comment(req: Request, res: Response, next: NextFunction) {
  const input = commentSchema.safeParse(req.body);
  if (!input.success) {
    invalid(res, input.error.issues[0]?.message ?? "Invalid comment");
    return;
  }
  try {
    const comment = await ideas.addComment(routeParam(req, "id"), req.user!.id, input.data.content);
    res.status(201).json({ success: true, data: { comment } });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function removeComment(req: Request, res: Response, next: NextFunction) {
  try {
    await ideas.deleteComment(routeParam(req, "commentId"), req.user!.id, req.user!.role === "admin");
    res.status(204).end();
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function editComment(req: Request, res: Response, next: NextFunction) {
  const input = commentSchema.safeParse(req.body);
  if (!input.success) {
    invalid(res, input.error.issues[0]?.message ?? "Invalid comment");
    return;
  }
  try {
    const comment = await ideas.updateComment(
      routeParam(req, "commentId"),
      req.user!.id,
      input.data.content,
    );
    res.json({ success: true, data: { comment } });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function listPending(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ success: true, data: { ideas: await ideas.listPendingIdeas() } });
  } catch (error) {
    next(error);
  }
}

export async function listPublished(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ success: true, data: { ideas: await ideas.listPublishedIdeas() } });
  } catch (error) {
    next(error);
  }
}

export async function review(req: Request, res: Response, next: NextFunction) {
  const input = reviewSchema.safeParse(req.body);
  if (!input.success) {
    invalid(res, input.error.issues[0]?.message ?? "Invalid review");
    return;
  }
  try {
    const reason = input.data.status === "rejected" ? input.data.rejectionReason : "";
    const idea = await ideas.reviewIdea(routeParam(req, "id"), input.data.status, reason);
    res.json({ success: true, data: { idea } });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function feature(req: Request, res: Response, next: NextFunction) {
  const input = z.object({ isFeatured: z.boolean() }).safeParse(req.body);
  if (!input.success) {
    invalid(res, input.error.issues[0]?.message ?? "Invalid featured status");
    return;
  }
  try {
    const idea = await ideas.setFeatured(routeParam(req, "id"), input.data.isFeatured);
    res.json({ success: true, data: { idea } });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function archive(req: Request, res: Response, next: NextFunction) {
  try {
    const idea = await ideas.archiveIdea(routeParam(req, "id"));
    res.json({ success: true, data: { idea } });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function unpublish(req: Request, res: Response, next: NextFunction) {
  try {
    const idea = await ideas.unpublishIdea(routeParam(req, "id"));
    res.json({ success: true, data: { idea } });
  } catch (error) {
    if (sendError(res, error)) return;
    next(error);
  }
}

export async function listComments(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ success: true, data: { comments: await ideas.listRecentComments() } });
  } catch (error) {
    next(error);
  }
}

import { Router } from "express";
import { authenticate, optionalAuthenticate } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/role.middleware.js";
import * as controller from "./idea.controller.js";

const router = Router();

router.get("/", optionalAuthenticate, controller.listPublic);
router.get("/mine", authenticate, requireRole("member"), controller.listMine);
router.get("/mine/:id", authenticate, requireRole("member"), controller.getMine);
router.post("/expand", authenticate, requireRole("member"), controller.expandDraft);
router.post("/", authenticate, requireRole("member"), controller.create);
router.get("/:id", optionalAuthenticate, controller.getPublic);
router.put("/:id", authenticate, requireRole("member"), controller.updateMine);
router.delete("/:id", authenticate, requireRole("member"), controller.withdrawMine);
router.put("/:id/vote", authenticate, requireRole("member"), controller.vote);
router.post("/:id/comments", authenticate, requireRole("member"), controller.comment);
router.delete(
  "/:id/comments/:commentId",
  authenticate,
  requireRole("member", "admin"),
  controller.removeComment,
);
router.put(
  "/:id/comments/:commentId",
  authenticate,
  requireRole("member"),
  controller.editComment,
);

router.get("/admin/pending", authenticate, requireRole("admin"), controller.listPending);
router.get("/admin/published", authenticate, requireRole("admin"), controller.listPublished);
router.get("/admin/comments", authenticate, requireRole("admin"), controller.listComments);
router.put("/:id/unpublish", authenticate, requireRole("admin"), controller.unpublish);
router.put("/:id/review", authenticate, requireRole("admin"), controller.review);
router.put("/:id/featured", authenticate, requireRole("admin"), controller.feature);
router.put("/:id/archive", authenticate, requireRole("admin"), controller.archive);

export default router;

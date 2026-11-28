import express from "express";
import { protect } from "../middlewares/authMiddlewware.js";
import { resolveWorkspace, requireRole } from "../middlewares/workspaceMiddleware.js";
import { deletePost, generatePost, getGenerations, getPost, getPosts, schedulePost, updatePost } from "../controllers/postController.js";
import { upload } from "../config/multer.js";
import { aiGenerationLimiter } from "../middlewares/rateLimit.js";
import { enforceQuota } from "../middlewares/quota.js";

const postRouter = express.Router();

postRouter.get('/', protect, resolveWorkspace, requireRole("viewer"), getPosts);
postRouter.get('/generations', protect, resolveWorkspace, requireRole("viewer"), getGenerations);
// The quota is checked before multer so an over-quota upload is not even parsed.
postRouter.post('/', protect, resolveWorkspace, requireRole("editor"), enforceQuota("postsPerMonth"), upload.single("media"), schedulePost);
// Rate-limited after `protect` so the limiter can key on the user id.
postRouter.post('/generate', protect, resolveWorkspace, requireRole("editor"), aiGenerationLimiter, enforceQuota("aiGenerationsPerMonth"), generatePost);

// Declared after '/generations' and '/generate' so those literals win the match.
postRouter.get('/:id', protect, resolveWorkspace, requireRole("viewer"), getPost);
postRouter.patch('/:id', protect, resolveWorkspace, requireRole("editor"), upload.single("media"), updatePost);
postRouter.delete('/:id', protect, resolveWorkspace, requireRole("editor"), deletePost);

export default postRouter;

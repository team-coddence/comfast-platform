import { Router } from "express";
import {
    changePassword, confirmPasswordReset, getProviders, loginUser, logoutUser, me, refreshSession,
    registerUser, requestPasswordReset, resendVerification, updateMe, verifyEmail,
} from "../controllers/authController.js";
import { protect } from "../middlewares/authMiddlewware.js";
import { authLimiter } from "../middlewares/rateLimit.js";

const authRouter = Router();

authRouter.get('/providers', getProviders)
authRouter.post('/register', authLimiter, registerUser)
authRouter.post('/login', authLimiter, loginUser)
authRouter.post('/token/refresh', refreshSession)
authRouter.post('/logout', logoutUser)

authRouter.get('/me', protect, me)
authRouter.patch('/me', protect, updateMe)
authRouter.post('/change-password', protect, changePassword)

authRouter.post('/password-reset', authLimiter, requestPasswordReset)
authRouter.post('/password-reset/confirm', authLimiter, confirmPasswordReset)
authRouter.post('/verify-email', verifyEmail)
authRouter.post('/verify-email/resend', protect, resendVerification)

export default authRouter;

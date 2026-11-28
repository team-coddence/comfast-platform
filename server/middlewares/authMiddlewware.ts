import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { env } from "../config/env.js";
import { sendError } from "../utils/apiError.js";
import { userLimiter } from "./rateLimit.js";


export interface AuthRequest extends Request{
    user?: any;
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction) => {
    if(!req.headers.authorization?.startsWith("Bearer")){
        sendError(res, 401, "not_authenticated", "Vous devez être connecté pour accéder à cette ressource.");
        return;
    }

    try {
        const token = req.headers.authorization.split(" ")[1];
        const decoded: any = jwt.verify(token, env.jwtSecret)

        // Only access tokens open the API. Tokens minted before access/refresh
        // were split carry no `type` and are rejected, forcing one re-login.
        if(decoded?.type !== "access"){
            sendError(res, 401, "token_invalid", "Votre session n'est plus valide. Veuillez vous reconnecter.");
            return;
        }

        const user = await User.findById(decoded.id).select("-password")
        // The token may still be valid for a user that has since been deleted;
        // without this check every controller would dereference a null user.
        if(!user){
            sendError(res, 401, "token_invalid", "Votre session n'est plus valide. Veuillez vous reconnecter.");
            return;
        }

        // A password change signs out every token issued before it.
        if(user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime() - 1000){
            sendError(res, 401, "token_invalid", "Votre session n'est plus valide. Veuillez vous reconnecter.");
            return;
        }

        if(user.status === "suspended"){
            sendError(res, 403, "account_suspended", "Votre compte est suspendu. Contactez le support.");
            return;
        }

        req.user = user;
        // Per-user ceiling, applied here because only now is the user known.
        userLimiter(req, res, next);
    } catch (error: any) {
        // Expiry is the routine case — the client refreshes on it. Other jwt
        // errors stay generic: distinguishing "malformed" from "bad signature"
        // helps an attacker probe the token format.
        if (error?.name === "TokenExpiredError") {
            sendError(res, 401, "token_expired", "Votre session a expiré.");
            return;
        }
        sendError(res, 401, "token_invalid", "Votre session n'est plus valide. Veuillez vous reconnecter.");
    }
}

/** Platform back office. Must be chained after `protect`. */
export const requireSuperAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== "superadmin") {
        sendError(res, 403, "forbidden", "Cette section est réservée aux super-administrateurs.");
        return;
    }
    next();
}

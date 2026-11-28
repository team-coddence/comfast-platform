import { Request, Response } from 'express';
import { primaryFrontendUrl } from '../config/env.js';
import { issueSession } from '../services/tokenService.js';
import { logError } from '../utils/redact.js';

export const oauthSuccess = async (req: Request, res: Response) => {
    const user = req.user as any;
    if (!user || user.status === "suspended") {
        return res.redirect(`${primaryFrontendUrl}/login?error=oauth_failed`);
    }

    try {
        const { access, refresh } = await issueSession(user._id.toString(), req);
        // In the fragment, not the query string: a fragment is never sent to a
        // server, so the tokens stay out of access logs and Referer headers.
        const fragment = new URLSearchParams({ access, refresh }).toString();
        return res.redirect(`${primaryFrontendUrl}/auth/callback#${fragment}`);
    } catch (error) {
        logError("OAuth session creation failed", error);
        return res.redirect(`${primaryFrontendUrl}/login?error=oauth_failed`);
    }
}

export const oauthFailure = (_req: Request, res: Response) => res.redirect(`${primaryFrontendUrl}/login?error=oauth_failed`);

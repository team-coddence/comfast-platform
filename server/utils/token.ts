import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// No fallback secret: signing with a hard-coded default would let anyone who
// reads this repository forge a session token for any user. JWT_SECRET is
// validated at boot instead.
//
// Access tokens are short-lived (15 min by default) and carry `type: "access"`
// so nothing else signed with the same key can be replayed as one. Sessions are
// extended through the rotating refresh tokens in services/tokenService.ts.
export const generateToken = (id: string): string =>
    jwt.sign({ id, type: "access" }, env.jwtSecret, { expiresIn: env.accessTokenTtl as jwt.SignOptions["expiresIn"] });

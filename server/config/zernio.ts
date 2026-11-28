import { Zernio } from '@zernio/node'
import { env, isServiceConfigured } from './env.js'

// The SDK throws in its constructor when the key is missing, and this module
// is imported (transitively) by server.ts before assertEnvironment() runs — so
// building the client at import time crashed the boot with an SDK stack trace.
// The client is now built on first use instead, and a deployment without a key
// boots with social publishing disabled, like the other optional services.

export const isZernioConfigured = () => isServiceConfigured("zernio");

export class ZernioNotConfiguredError extends Error {
    constructor() {
        super("Zernio is not configured (ZERNIO_API_KEY is empty)");
    }
}

let client: Zernio | null = null;

const getClient = (): Zernio => {
    if (!isZernioConfigured()) throw new ZernioNotConfiguredError();
    client ??= new Zernio({ apiKey: env.zernioApiKey, baseURL: "https://zernio.com/api" });
    return client;
}

// Same surface as the SDK client (`zernio.posts.createPost(...)`), resolved on
// first property access, so call sites are unchanged.
const zernio = new Proxy({} as Zernio, {
    get: (_target, property) => Reflect.get(getClient(), property),
});

export default zernio

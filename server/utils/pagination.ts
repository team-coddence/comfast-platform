import { Request } from "express";

// `?page=&page_size=` → `{ count, next, previous, results }`.

const MAX_PAGE_SIZE = 500;

export interface PageParams {
    page: number;
    pageSize: number;
    skip: number;
}

export const parsePage = (req: Request, defaultSize = 20): PageParams => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
    const requested = Number.parseInt(String(req.query.page_size ?? defaultSize), 10) || defaultSize;
    const pageSize = Math.min(Math.max(1, requested), MAX_PAGE_SIZE);
    return { page, pageSize, skip: (page - 1) * pageSize };
}

/** True when the caller opted into the paginated envelope on an endpoint that also returns plain arrays. */
export const wantsPage = (req: Request) => req.query.page !== undefined || req.query.page_size !== undefined;

const pageUrl = (req: Request, page: number): string => {
    const url = new URL(req.originalUrl, "http://placeholder");
    url.searchParams.set("page", String(page));
    return `${url.pathname}${url.search}`;
}

export const paginated = <T>(req: Request, { page, pageSize }: PageParams, count: number, results: T[]) => ({
    count,
    next: page * pageSize < count ? pageUrl(req, page + 1) : null,
    previous: page > 1 ? pageUrl(req, page - 1) : null,
    results,
})

/** Escapes user input before it goes into a RegExp used as a `?search=` filter. */
export const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

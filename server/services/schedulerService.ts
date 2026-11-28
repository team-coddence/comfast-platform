import cron from "node-cron";
import { Post } from "../models/Post.js";
import { Account } from "../models/Account.js";
import zernio, { isZernioConfigured } from "../config/zernio.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { logError } from "../utils/redact.js";
import { ensureWorkspaceForUser } from "./workspaceService.js";
import { notify } from "./notificationService.js";

const postLabel = (post: any) => post.title || String(post.content ?? "").split("\n")[0].slice(0, 60);

export const initScheduler = ()=>{
    if(!isZernioConfigured()){
        // Nothing could be published: leave scheduled posts untouched rather
        // than marking every one of them failed. They go out once a key is set.
        console.warn("[scheduler] Zernio is not configured — automatic publishing is paused.");
        return;
    }
    cron.schedule("* * * * *", async ()=>{
        try {
            const now = new Date();
            const postsToPublish = await Post.find({status: "scheduled", scheduledFor: {$lte: now}});

            for (const post of postsToPublish) {
                try {
                    // Legacy posts written before workspaces exist have no
                    // `workspace`. Querying with `undefined` silently matches
                    // nothing, which would leave them stuck as "scheduled"
                    // forever rather than failing visibly. Resolve the author's
                    // workspace instead. Remove once the backfill has been
                    // verified in every environment.
                    const workspaceId = post.workspace ?? (await ensureWorkspaceForUser({_id: post.user}))._id;

                    const accounts = await Account.find({
                        workspace: workspaceId,
                        platform: {$in: post.platforms},
                        status: "connected",
                        zernioAccountId: {$exists: true}
                    })

                    if(accounts.length === 0){
                        console.log(`No connected Zernio accounts found for post ${post._id}`);
                        continue;
                    }
                    const zernioPlatforms = accounts.map((acc)=>{
                        const target: any = {
                            platform: acc.platform as any,
                            accountId: acc.zernioAccountId!,
                        }
                        // TikTok direct posts require a privacy level and interaction
                        // settings. SELF_ONLY is the universally-allowed option and the
                        // only one permitted while the app is in TikTok's unaudited mode.
                        if(acc.platform === "tiktok"){
                            target.platformSpecificData = {
                                privacyLevel: "SELF_ONLY",
                                allowComment: true,
                                allowDuet: true,
                                allowStitch: true,
                            }
                        }
                        return target;
                    })

                    const payload = {
                        content: post.content,
                        publishNow: true,
                        ...(post.mediaUrl ? {mediaItems: [{type: post.mediaType || "image", url: post.mediaUrl}]} : {}),
                        platforms: zernioPlatforms,
                    }

                    console.log(`Publishing post ${post._id} to Zernio with media: ${post.mediaUrl || "none"}`)

                    const response = await zernio.posts.createPost({
                        body: payload
                    })

                    const publishedPost = (response.data as any)?.post || response.data;

                    if(!publishedPost){
                        throw new Error("Failed to get post object from Zernio response");
                    }

                    console.log(`Zernio post created: ${publishedPost._id || publishedPost.id}`);

                    post.status = "published";
                    await post.save();

                    await ActivityLog.create({
                        workspace: workspaceId,
                        // Kept so the activity feed can still attribute the post
                        // to its author.
                        user: post.user,
                        actionType: "POST_PUBLISHED",
                        description: `Published post to ${accounts.map((a) => a.platform).join(", ")} `,
                        relatedPost: post._id,
                    })

                    await notify(post.user, {
                        type: "post_published",
                        title: "Publication en ligne",
                        body: `« ${postLabel(post)} » a été publiée sur ${accounts.map((a) => a.platform).join(", ")}.`,
                        link: "/dashboard",
                        workspace: workspaceId,
                    })
                    
                } catch (err: any) {
                    logError(`Failed to publish post ${post._id}`, err?.response?.data || err);
                    post.status = "failed";
                    await post.save();
                    await notify(post.user, {
                        type: "post_failed",
                        title: "Échec de publication",
                        body: `« ${postLabel(post)} » n'a pas pu être publiée. Vérifiez vos comptes connectés puis replanifiez-la.`,
                        link: "/dashboard",
                        workspace: post.workspace,
                    })
                }
            }
            if(postsToPublish.length > 0){
                console.log(`Evaluated ${postsToPublish.length} posts at ${now.toISOString()}`);
            }
        } catch (error) {
            logError("Error in scheduler", error);
        }
    })
     console.log("Scheduler service initialized.");
}
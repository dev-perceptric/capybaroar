import { listBrands, mayUseBrand } from "@/lib/brands";
import { canApprove } from "@/lib/session";
import { mobileRoute } from "@/lib/mobile/http";

export const dynamic = "force-dynamic";

/** Who is signed in, and what the app shows them. */
export const GET = mobileRoute(async ({ ctx }) => ({
  body: {
    user_id: ctx.userId,
    role: ctx.role,
    can_approve: canApprove(ctx.role),
    workspace: { id: ctx.workspaceId, name: ctx.workspaceName, timezone: ctx.timezone },
    brands: (await listBrands(ctx.workspaceId)).filter((b) => mayUseBrand(ctx, b.id)).map((b) => ({ id: b.id, name: b.name })),
  },
}));

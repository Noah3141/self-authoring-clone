import type { PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";

/** Throws unless the epoch exists and belongs to this user */
export async function assertOwnsEpoch(
    db: PrismaClient,
    epochId: string,
    userId: string,
): Promise<void> {
    const owned = await db.epoch.count({ where: { id: epochId, userId } });
    if (!owned) {
        throw new TRPCError({ code: "NOT_FOUND" });
    }
}

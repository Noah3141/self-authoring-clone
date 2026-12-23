import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const deleteRouter = createTRPCRouter({
    epochs: {
        all: protectedProcedure.mutation(async ({ ctx }) => {
            const deleted = await ctx.db.epoch.deleteMany({
                where: {
                    userId: ctx.session.user.id,
                },
            });
        }),
    },
    epoch: {
        byId: protectedProcedure
            .input(z.object({ epochId: z.string() }))
            .mutation(async ({ ctx, input }) => {
                await ctx.db.$transaction(async (tx) => {
                    const deleted = await tx.epoch.delete({
                        where: {
                            id: input.epochId,
                            userId: ctx.session.user.id,
                        },
                    });

                    // One at a time, lowest first: (userId, order) is unique
                    const later = await tx.epoch.findMany({
                        where: {
                            userId: ctx.session.user.id,
                            order: { gt: deleted.order },
                        },
                        orderBy: { order: "asc" },
                    });
                    for (const epoch of later) {
                        await tx.epoch.update({
                            where: { id: epoch.id },
                            data: { order: epoch.order - 1 },
                        });
                    }
                });
            }),
    },
    experience: {
        byId: protectedProcedure
            .input(z.object({ experienceId: z.string() }))
            .mutation(async ({ ctx, input }) => {
                await ctx.db.$transaction(async (tx) => {
                    const target = await tx.experience.findUnique({
                        where: {
                            id: input.experienceId,
                            userId: ctx.session.user.id,
                        },
                        select: { epochId: true },
                    });

                    if (!target) {
                        throw new TRPCError({ code: "NOT_FOUND" });
                    }

                    const inEpoch = {
                        userId: ctx.session.user.id,
                        epochId: target.epochId,
                    };

                    if ((await tx.experience.count({ where: inEpoch })) <= 1) {
                        throw new TRPCError({
                            code: "BAD_REQUEST",
                            message:
                                "If you want to remove this epoch entirely, do so from the Epochs page.",
                        });
                    }

                    await tx.experience.delete({
                        where: { id: input.experienceId },
                    });

                    const remaining = await tx.experience.findMany({
                        where: inEpoch,
                        orderBy: { order: "asc" },
                        select: { id: true },
                    });
                    for (const [i, experience] of remaining.entries()) {
                        await tx.experience.update({
                            where: { id: experience.id },
                            data: { order: i + 1 },
                        });
                    }
                });
            }),
    },

    futureAuthoring: protectedProcedure.mutation(async ({ ctx }) => {
        // deleteMany, so goals are cleared even if there is no essay record
        await ctx.db.$transaction([
            ctx.db.futureAuthoring.deleteMany({
                where: { userId: ctx.session.user.id },
            }),
            ctx.db.goal.deleteMany({
                where: { userId: ctx.session.user.id },
            }),
        ]);
    }),
});

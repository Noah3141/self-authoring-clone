import { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";
import { hashPassword, verifyPassword } from "~/server/password";

const newPassword = z
    .string()
    .min(8, "Passwords need at least 8 characters.")
    .max(200);

export const userRouter = createTRPCRouter({
    epochs: {
        all: protectedProcedure.query(async ({ ctx }) => {
            return await ctx.db.epoch.findMany({
                where: {
                    userId: ctx.session.user.id,
                },
            });
        }),
    },

    create: publicProcedure
        .input(
            z.object({
                email: z.string().email("Please enter a valid email address."),
                password: newPassword,
            }),
        )
        .mutation(async ({ ctx, input }) => {
            const email = input.email.toLowerCase();

            const role = ["noah3141@gmail.com"].includes(email)
                ? "admin"
                : "user";

            try {
                await ctx.db.user.create({
                    data: {
                        email,
                        password: await hashPassword(input.password),
                        role,
                    },
                });
            } catch (e) {
                if (
                    e instanceof Prisma.PrismaClientKnownRequestError &&
                    e.code === "P2002"
                ) {
                    throw new TRPCError({
                        code: "CONFLICT",
                        message: "An account with that email already exists!",
                    });
                }
                throw e;
            }

            return {
                created: true,
            };
        }),

    changePassword: protectedProcedure
        .input(z.object({ currentPassword: z.string().max(200), newPassword }))
        .mutation(async ({ ctx, input }) => {
            const user = await ctx.db.user.findUnique({
                where: { id: ctx.session.user.id },
            });

            if (
                !user ||
                !(await verifyPassword(input.currentPassword, user.password))
            ) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Your current password is not right.",
                });
            }

            await ctx.db.user.update({
                where: { id: user.id },
                data: {
                    password: await hashPassword(input.newPassword),
                    sessionVersion: { increment: 1 },
                },
            });

            return { changed: true };
        }),
});

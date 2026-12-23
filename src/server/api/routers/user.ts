import { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";
import { hashPassword } from "~/server/password";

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
                password: z
                    .string()
                    .min(8, "Passwords need at least 8 characters.")
                    .max(200),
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
});

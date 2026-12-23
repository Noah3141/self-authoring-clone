import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { wordCount } from "~/utils/authoring";

export const suiteRouter = createTRPCRouter({
    wordCounts: {
        all: protectedProcedure.query(async ({ ctx }) => {
            const epochs = await ctx.db.epoch.findMany({
                where: {
                    userId: ctx.session.user.id,
                },
                include: {
                    experiences: {
                        include: {
                            extendedAnalysis: true,
                        },
                    },
                },
            });

            const futureAuthoring = await ctx.db.futureAuthoring.findUnique({
                where: { userId: ctx.session.user.id },
            });

            const goals = await ctx.db.goal.findMany({
                where: {
                    userId: ctx.session.user.id,
                },
            });

            const futureTexts = [
                futureAuthoring?.careerLife,
                futureAuthoring?.familyLife,
                futureAuthoring?.idealFuture,
                futureAuthoring?.improveYourHabits,
                futureAuthoring?.leisureLife,
                futureAuthoring?.oneThingYouCouldDoBetter,
                futureAuthoring?.qualitiesYouAdmire,
                futureAuthoring?.socialLife,
                futureAuthoring?.thingsToLearnAbout,
                futureAuthoring?.worstFuture,
                ...goals.flatMap((goal) => [
                    goal.description,
                    goal.impactAnalysis,
                    goal.motiveAnalysis,
                    goal.obstacleAnalysis,
                    goal.strategicAnalysis,
                ]),
            ];

            const pastTexts = epochs.flatMap((epoch) =>
                epoch.experiences.flatMap((experience) => [
                    experience.description,
                    experience.basicAnalysis,
                    experience.extendedAnalysis?.effectAnalysis,
                    experience.extendedAnalysis?.eventAnalysis,
                ]),
            );

            return {
                futureAuthoring: { wordCount: wordCount(...futureTexts) },
                pastAuthoring: { wordCount: wordCount(...pastTexts) },
            };
        }),
    },
});

import { type NextPage } from "next";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/router";
import React, { useState } from "react";
import toast from "react-hot-toast";
import Button from "~/components/Common/Button";
import SignInRequired from "~/components/Partials/SignInRequired";
import BaseLayout from "~/layouts/Base";
import HomeLayout from "~/layouts/Home";
import { api } from "~/utils/api";

const fields = [
    { name: "currentPassword", label: "Current password" },
    { name: "newPassword", label: "New password" },
    { name: "confirmPassword", label: "Confirm new password" },
] as const;

const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };

const ChangePasswordPage: NextPage = () => {
    const router = useRouter();
    const session = useSession();
    const [input, setInput] = useState(empty);
    const { mutateAsync: changePassword } =
        api.user.changePassword.useMutation();

    if (session.status === "loading") return null;
    const email = session.data?.user.email;
    if (!email) return <SignInRequired />;

    const submit = async () => {
        const id = "change-password";
        if (input.newPassword !== input.confirmPassword) {
            toast.error("New passwords must match!", { id });
            return;
        }

        try {
            await changePassword({
                currentPassword: input.currentPassword,
                newPassword: input.newPassword,
            });
        } catch (e) {
            const error = e as {
                message: string;
                data?: {
                    zodError?: { fieldErrors: Record<string, string[]> };
                };
            };
            toast.error(
                error.data?.zodError?.fieldErrors.newPassword?.[0] ??
                    error.message,
                { id },
            );
            return;
        }

        // The change signed out every session, this one included
        const res = await signIn("credentials", {
            email,
            password: input.newPassword,
            redirect: false,
        });
        setInput(empty);
        toast.success("Password changed.", { id });
        void router.push(res?.ok ? "/" : "/auth/sign-in");
    };

    return (
        <BaseLayout>
            <HomeLayout>
                <section>
                    <h1>Change Password</h1>

                    <p>
                        Changing your password signs you out everywhere else.
                    </p>

                    <form
                        className="flex flex-col justify-center gap-12 pt-16 "
                        onSubmit={(e) => {
                            e.preventDefault();
                            void submit();
                        }}
                    >
                        <div className="flex flex-col gap-3">
                            {fields.map(({ name, label }) => (
                                <div
                                    key={name}
                                    className="flex w-full flex-col justify-between gap-1"
                                >
                                    <label htmlFor={name}>{label}</label>
                                    <input
                                        id={name}
                                        type="password"
                                        autoComplete={
                                            name === "currentPassword"
                                                ? "current-password"
                                                : "new-password"
                                        }
                                        value={input[name]}
                                        onChange={(e) => {
                                            const { value } = e.target;
                                            setInput((p) => ({
                                                ...p,
                                                [name]: value,
                                            }));
                                        }}
                                        className="w-96 rounded border border-neutral-400 p-1 hover:bg-neutral-100"
                                    />
                                </div>
                            ))}
                        </div>

                        <Button
                            onClick={(e) => {
                                e.preventDefault();
                                void submit();
                            }}
                        >
                            Change password
                        </Button>
                    </form>
                </section>
            </HomeLayout>
        </BaseLayout>
    );
};

export default ChangePasswordPage;

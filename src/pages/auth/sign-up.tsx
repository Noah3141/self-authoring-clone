import type { NextPage } from "next";
import { signIn } from "next-auth/react";
import { useRouter } from "next/router";
import React, { useState } from "react";
import toast from "react-hot-toast";
import Button from "~/components/Common/Button";
import BaseLayout from "~/layouts/Base";
import HomeLayout from "~/layouts/Home";
import { api } from "~/utils/api";

type Credentials = {
    email: string;
    password: string;
    confirmPass: string;
};

const SignUpPage: NextPage = () => {
    const router = useRouter();
    const [credentials, setCredentials] = useState<Credentials>({
        email: "",
        password: "",
        confirmPass: "",
    });

    const { mutateAsync: createUser } = api.user.create.useMutation({
        onMutate: () => {
            toast.loading("Creating account...", { id: "create-user-toast" });
        },
        onSuccess: () => {
            toast.success("Account created!", { id: "create-user-toast" });
        },
        onError: (e) => {
            const message =
                e.data?.zodError?.fieldErrors.password?.[0] ??
                e.data?.zodError?.fieldErrors.email?.[0] ??
                e.message;
            toast.error(message, { id: "create-user-toast" });
        },
    });

    return (
        <BaseLayout>
            <HomeLayout>
                <section>
                    <h1>Sign Up</h1>

                    <p>
                        Please enter your email and password.
                    </p>

                    <form
                        className="flex flex-col justify-center gap-12 pt-16 "
                        action=""
                    >
                        <div className="flex flex-col gap-3">
                            <div className="flex w-full flex-col justify-between gap-1">
                                <label htmlFor="email">Email</label>
                                <input
                                    placeholder="Email"
                                    id="email"
                                    value={credentials.email}
                                    onChange={(e) => {
                                        setCredentials((p) => ({
                                            ...p,
                                            email: e.target.value,
                                        }));
                                    }}
                                    type="email"
                                    className="w-96 rounded border border-neutral-400 p-1 autofill:bg-info-200 hover:cursor-pointer hover:bg-neutral-100 hover:autofill:bg-info-300 focus:cursor-text"
                                />
                            </div>
                            <div className="flex w-full flex-col justify-between gap-1">
                                <label htmlFor="password">Password</label>
                                <input
                                    placeholder="Password"
                                    value={credentials.password}
                                    onChange={(e) => {
                                        setCredentials((p) => ({
                                            ...p,
                                            password: e.target.value,
                                        }));
                                    }}
                                    id="password"
                                    type="password"
                                    className="w-96 rounded border border-neutral-400 p-1 autofill:bg-info-200 hover:cursor-pointer hover:bg-neutral-100 hover:autofill:bg-info-300 focus:cursor-text"
                                />
                            </div>
                            <div className="flex w-full flex-col justify-between gap-1">
                                <label htmlFor="password">
                                    Confirm Password
                                </label>
                                <input
                                    placeholder="Password"
                                    value={credentials.confirmPass}
                                    onChange={(e) => {
                                        setCredentials((p) => ({
                                            ...p,
                                            confirmPass: e.target.value,
                                        }));
                                    }}
                                    id="password"
                                    type="password"
                                    className="w-96 rounded border border-neutral-400 p-1 autofill:bg-info-200 hover:cursor-pointer hover:bg-neutral-100 hover:autofill:bg-info-300 focus:cursor-text"
                                />
                            </div>
                        </div>

                        <Button
                            onClick={async (e) => {
                                e.preventDefault();

                                if (
                                    credentials.password !==
                                    credentials.confirmPass
                                ) {
                                    toast.error("Passwords must match!", {
                                        id: "password-match",
                                    });
                                    return;
                                }

                                try {
                                    await createUser({
                                        email: credentials.email,
                                        password: credentials.password,
                                    });
                                } catch {
                                    return; // onError has said why
                                }

                                const res = await signIn("credentials", {
                                    email: credentials.email,
                                    password: credentials.password,
                                    redirect: false,
                                });

                                if (!!res?.ok) {
                                    await router.push("/");
                                    void toast.success("Signed in!");
                                } else {
                                    await router.push("/auth/sign-in");
                                    void toast.error(
                                        "Something went wrong signing you in!",
                                    );
                                }
                            }}
                        >
                            Sign up
                        </Button>
                    </form>
                </section>
            </HomeLayout>
        </BaseLayout>
    );
};

export default SignUpPage;

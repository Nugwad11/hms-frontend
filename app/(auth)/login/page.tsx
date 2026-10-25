import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to your Meridian hospital workspace.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; passwordChanged?: string }>;
}) {
  // `next` is set by `proxy.ts` when an anonymous visitor hits a protected deep
  // link, so a successful sign-in returns them to where they were headed.
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const passwordChanged = params.passwordChanged === "1";

  return <LoginForm next={next} passwordChanged={passwordChanged} />;
}

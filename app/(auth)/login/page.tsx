import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to your Meridian hospital workspace.",
};

export default function LoginPage() {
  return <LoginForm />;
}
import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Start a free 14-day trial of Meridian hospital management.",
};

export default function SignUpPage() {
  return <SignUpForm />;
}
import type { Metadata } from "next";
import { RequiredPasswordChangeForm } from "@/components/auth/required-password-change-form";

export const metadata: Metadata = {
  title: "Change password",
  description: "Choose a new password to continue to your hospital workspace.",
};

export default function ChangePasswordPage() {
  return <RequiredPasswordChangeForm />;
}

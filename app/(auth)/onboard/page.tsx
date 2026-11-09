import type { Metadata } from "next";
import { OnboardForm } from "@/components/auth/onboard-form";

export const metadata: Metadata = {
  title: "Hospital Setup & Onboarding",
  description: "Set up your hospital profile, brand customizations, and super administrator account.",
};

export default function OnboardPage() {
  return <OnboardForm />;
}

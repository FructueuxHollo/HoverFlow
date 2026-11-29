import type { Metadata } from "next";
import { LoginForm } from "@/components/pages/login-form";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return <LoginForm />;
}

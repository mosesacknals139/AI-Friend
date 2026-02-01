import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { LoginForm } from "@/components/auth/LoginForm";
import { SignUpForm } from "@/components/auth/SignUpForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ signup?: string; error?: string }>;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/chat");

  const params = await searchParams;
  const isSignUp = params.signup === "1";

  return (
    <div className="flex min-h-screen items-center justify-center px-4 bg-white">
      <div className="w-full max-w-md">
        {isSignUp ? <SignUpForm /> : <LoginForm />}
        {params.error === "auth" && (
          <p className="mt-4 text-sm text-red-600">Authentication error. Try again.</p>
        )}
      </div>
    </div>
  );
}

// RESPONSIBILITY: Root entry point — redirects to /dashboard immediately.
// Server Component only — no JSX, no client code.

import { redirect } from "next/navigation";

export default function RootPage(): never {
  redirect("/dashboard");
}

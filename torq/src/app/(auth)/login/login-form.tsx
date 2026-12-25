"use client";

import { Button } from "@/components/ui/button";
import { useFormAction } from "@/hooks/use-form-action";
import { startTabSession } from "@/lib/tab-session";
import { FormField } from "@/components/form-field";
import { login, type FormState } from "../actions";

export function LoginForm() {
  const [state, onSubmit, pending] = useFormAction<FormState>(login, {});

  return (
    <form
      // POST, so a submit before the page has finished loading never puts the
      // password in the address bar.
      method="post"
      onSubmit={(e) => {
        startTabSession();
        onSubmit(e);
      }}
      className="grid gap-4"
    >
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        errors={state.fieldErrors?.email}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state.fieldErrors?.password}
      />
      {state.error && (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" loading={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}

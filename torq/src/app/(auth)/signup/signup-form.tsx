"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/form-field";
import { registerGym, type FormState } from "../actions";

export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    registerGym,
    {},
  );

  if (state.success) {
    return (
      <p role="status" className="bg-primary/10 rounded-lg p-4 text-sm">
        {state.success}
      </p>
    );
  }

  const fe = state.fieldErrors;
  return (
    <form action={action} className="grid gap-4">
      <fieldset className="grid gap-4">
        <legend className="mb-1 text-sm font-semibold">Your gym</legend>
        <FormField
          label="Gym name"
          name="gymName"
          required
          errors={fe?.gymName}
        />
        <FormField
          label="City"
          name="city"
          autoComplete="address-level2"
          errors={fe?.city}
        />
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-1 text-sm font-semibold">Owner account</legend>
        <FormField
          label="Your full name"
          name="fullName"
          autoComplete="name"
          required
          errors={fe?.fullName}
        />
        <FormField
          label="Phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+91 98765 43210"
          errors={fe?.phone}
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          errors={fe?.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters"
          errors={fe?.password}
        />
      </fieldset>

      {state.error && (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating your gym…" : "Create gym"}
      </Button>
    </form>
  );
}

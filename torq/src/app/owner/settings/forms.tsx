"use client";

import { FormField } from "@/components/form-field";
import { FormStatus } from "@/components/form-status";
import { SubmitButton } from "@/components/submit-button";
import { useFormAction } from "@/hooks/use-form-action";
import type { FormState } from "@/lib/forms";
import { saveGym, saveOwnerProfile } from "./actions";

type Gym = {
  name: string;
  city: string | null;
  phone: string | null;
  address: string | null;
};
type Me = { fullName: string; phone: string | null; email: string | null };

export function GymForm({ gym }: { gym: Gym }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(saveGym, {});
  const fe = state.fieldErrors;
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <FormField
        label="Gym name"
        name="name"
        defaultValue={gym.name}
        required
        errors={fe?.name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="City"
          name="city"
          defaultValue={gym.city ?? ""}
          errors={fe?.city}
        />
        <FormField
          label="Phone"
          name="phone"
          type="tel"
          defaultValue={gym.phone ?? ""}
          errors={fe?.phone}
        />
      </div>
      <FormField
        label="Address"
        name="address"
        defaultValue={gym.address ?? ""}
        errors={fe?.address}
      />
      <FormStatus state={state} />
      <SubmitButton pending={pending} className="w-fit">
        Save gym details
      </SubmitButton>
    </form>
  );
}

export function OwnerProfileForm({ me }: { me: Me }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(
    saveOwnerProfile,
    {},
  );
  const fe = state.fieldErrors;
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <FormField
        label="Full name"
        name="fullName"
        defaultValue={me.fullName}
        required
        errors={fe?.fullName}
      />
      <FormField
        label="Phone"
        name="phone"
        type="tel"
        defaultValue={me.phone ?? ""}
        errors={fe?.phone}
      />
      <FormField
        label="Email"
        name="email"
        type="email"
        defaultValue={me.email ?? ""}
        required
        hint="This is also your login email"
        errors={fe?.email}
      />
      <FormStatus state={state} />
      <SubmitButton pending={pending} className="w-fit">
        Save profile
      </SubmitButton>
    </form>
  );
}

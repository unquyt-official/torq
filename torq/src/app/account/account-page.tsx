import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { MemberForm } from "@/app/owner/members/member-form";
import { TrainerForm } from "@/app/owner/trainers/trainer-form";
import { requireProfile } from "@/lib/auth";
import { saveMyProfile } from "./actions";
import { PasswordForm } from "./password-form";

/** "My profile" for members and trainers. */
export async function AccountPage() {
  const me = await requireProfile(["MEMBER", "TRAINER"]);
  return (
    <div className="stagger grid gap-6">
      <PageHeader
        title="My profile"
        description="Keep your details up to date. Your trainer uses them to plan your goals."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader>
            <CardTitle>Your details</CardTitle>
            <CardDescription>Your email is also your login.</CardDescription>
          </CardHeader>
          <CardContent>
            {me.role === "MEMBER" ? (
              <MemberForm member={me} action={saveMyProfile} />
            ) : (
              <TrainerForm trainer={me} action={saveMyProfile} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>
              Got a temporary password from your gym? Set your own here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

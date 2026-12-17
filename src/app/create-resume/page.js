import { redirect } from "next/navigation";

// Create Resume lives inside the student dashboard (sidebar item). Old / direct links land there.
export default function CreateResumeIndex() {
  redirect("/user-dashboard?tab=resume");
}

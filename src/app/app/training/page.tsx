import { redirect } from "next/navigation";

/** "My training" lives at /app/results; keep old links working. */
export default function TrainingRedirect() {
  redirect("/app/results");
}

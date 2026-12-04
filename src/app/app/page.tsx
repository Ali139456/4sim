"use client";

import { useStore } from "@/lib/store";
import { LearnerHome } from "@/components/dash/LearnerHome";
import { EducatorHome } from "@/components/dash/EducatorHome";
import { ResearcherHome } from "@/components/dash/ResearcherHome";
import { AdminHome } from "@/components/dash/AdminHome";

// Each role gets its own home screen.
export default function Home() {
  const role = useStore((s) => s.session)?.role;
  if (role === "learner") return <LearnerHome />;
  if (role === "researcher") return <ResearcherHome />;
  if (role === "admin") return <AdminHome />;
  return <EducatorHome />;
}

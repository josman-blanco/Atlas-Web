import type { Metadata } from "next";
import WorkoutPlayer from "@/components/WorkoutPlayer";

export const metadata: Metadata = { title: "Entrenar" };

export default function EntrenarPage() {
  return (
    <div className="mx-auto max-w-6xl px-0 sm:px-8 sm:py-8">
      <WorkoutPlayer />
    </div>
  );
}

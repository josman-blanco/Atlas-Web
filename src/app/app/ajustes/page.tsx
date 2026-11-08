import { requireUser } from "@/lib/auth";
import SettingsClient from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AjustesPage() {
  const user = await requireUser();
  return (
    <SettingsClient
      me={{
        name: user.name,
        email: user.email,
        sex: user.sex,
        age: user.age,
        heightCm: user.heightCm,
        weightKg: user.weightKg,
        level: user.level,
        goal: user.goal,
        activity: user.activity,
        diet: user.diet,
        location: user.location,
        equipment: user.equipment ?? [],
        notifyEnabled: user.notifyEnabled,
        notifyHour: user.notifyHour,
        soundEnabled: user.soundEnabled,
      }}
    />
  );
}

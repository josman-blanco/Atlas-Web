import { redirect } from "next/navigation";

/** Compatibilidad: la ruta canónica del panel es /admin. */
export default function LegacyAdminPage() {
  redirect("/admin");
}

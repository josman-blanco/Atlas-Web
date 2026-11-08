import type { Metadata } from "next";
import RegistroWizard from "@/components/RegistroWizard";

export const metadata: Metadata = { title: "Crear ficha" };

export default function RegistroPage() {
  return <RegistroWizard />;
}

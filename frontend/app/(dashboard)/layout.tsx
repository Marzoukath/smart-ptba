import { AppShell } from "@/components/app-shell"
import { Toaster } from "sonner"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <AppShell userRole="dg">{children}</AppShell>
      <Toaster position="top-right" richColors closeButton />
    </>
  )
}

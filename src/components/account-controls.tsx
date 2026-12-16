import { Bell } from "lucide-react";

/** Área superior reservada às notificações. */
export function AccountControls() {
  return <div className="flex items-center">
    <span aria-label="Notificações" title="Notificações" className="inline-flex size-10 items-center justify-center rounded-full border bg-card text-muted-foreground">
      <Bell className="h-5 w-5" />
    </span>
  </div>;
}

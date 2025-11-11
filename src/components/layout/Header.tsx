import { SidebarTrigger } from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <div className="flex h-16 items-center gap-4 px-6">
        <SidebarTrigger />
        
        <div className="flex-1">
          <h1 className="text-xl font-bold text-foreground">
            Equipment Inventory Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-medium text-foreground">Admin User</p>
            <p className="text-xs text-muted-foreground">administrator@system.com</p>
          </div>
          <Avatar>
            <AvatarFallback className="bg-primary text-primary-foreground">
              AU
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}

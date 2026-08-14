import { UserButton } from "@/features/auth/components/user-button"
import { VociMenuDashboard } from "./user-menu-analytics"
import { NotificationBell } from "@/features/social/notification-bell"
import { MessagesIcon } from "@/features/social/messages-icon"
import { ContattiIcon } from "@/features/social/contatti-icon"
import { Wordmark } from "@/components/brand/wordmark"

export const Navbar = () => {
  return (
    <nav className="flex h-14 w-full min-w-0 items-center border-b bg-white px-3 sm:px-4 lg:h-[68px] lg:border-b-0 lg:bg-transparent">
      <Wordmark href="/dashboard" className="text-[22px] lg:hidden" />
      <div className="ml-auto flex items-center gap-2">
        <ContattiIcon />
        <MessagesIcon />
        <NotificationBell />
        <UserButton extra={<VociMenuDashboard />} />
      </div>
    </nav>
  );
};

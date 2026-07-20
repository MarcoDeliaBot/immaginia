import { UserButton } from "@/features/auth/components/user-button"
import { NotificationBell } from "@/features/social/notification-bell"
import { MessagesIcon } from "@/features/social/messages-icon"

export const Navbar = () => {
  return (
    <nav className="w-full flex items-center p-4 h-[68px]">
      <div className="ml-auto flex items-center gap-2">
        <MessagesIcon />
        <NotificationBell />
        <UserButton />
      </div>
    </nav>
  );
};

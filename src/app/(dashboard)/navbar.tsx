import { UserButton } from "@/features/auth/components/user-button"
import { NotificationBell } from "@/features/social/notification-bell"

export const Navbar = () => {
  return (
    <nav className="w-full flex items-center p-4 h-[68px]">
      <div className="ml-auto flex items-center gap-2">
        <NotificationBell />
        <UserButton />
      </div>
    </nav>
  );
};

import { ChevronsLeft } from "lucide-react";

interface ToolSidebarCloseProps {
  onClick: () => void;
};

export const ToolSidebarClose = ({
  onClick,
}: ToolSidebarCloseProps) => {
  return (
    <button
      onClick={onClick}
      aria-label="close"
      className="group absolute right-2 top-2 z-10 flex size-11 items-center justify-center rounded-full border bg-white shadow-sm lg:-right-[1.80rem] lg:top-1/2 lg:h-[70px] lg:w-auto lg:-translate-y-1/2 lg:rounded-l-none lg:rounded-r-xl lg:border-l-0 lg:px-1 lg:pr-2 lg:shadow-none"
    >
      <ChevronsLeft className="size-5 rotate-90 text-black transition group-hover:opacity-75 lg:size-4 lg:rotate-0" />
    </button>
  );
};

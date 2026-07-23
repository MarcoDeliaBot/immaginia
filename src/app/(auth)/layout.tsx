interface AuthLayoutProps {
  children: React.ReactNode;
};

const AuthLayout = ({ children }: AuthLayoutProps) => {
  return ( 
    <div className="flex min-h-[100dvh] flex-col overflow-y-auto bg-[url(/bg.jpg)] bg-cover bg-top p-3 sm:p-6">
      <div className="z-[4] flex min-h-[calc(100dvh-1.5rem)] w-full flex-col items-center justify-center sm:min-h-[calc(100dvh-3rem)]">
        <div className="h-auto w-full max-w-[420px]">
          {children}
        </div>
      </div>
      <div className="fixed inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.8),rgba(0,0,0,.4),rgba(0,0,0,.8))] z-[1]" />
    </div>
  );
};
 
export default AuthLayout;

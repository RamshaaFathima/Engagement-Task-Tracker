import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In — Ramsha's Wedding Tracker",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-rose-gold-ivory px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo / branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-rose-gold-blush mb-4">
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M16 4C16 4 8 8 8 16C8 20.418 11.582 24 16 24C20.418 24 24 20.418 24 16C24 8 16 4 16 4Z"
                fill="#B76E79"
                opacity="0.7"
              />
              <path
                d="M16 8C16 8 10 11 10 16C10 19.314 12.686 22 16 22C19.314 22 22 19.314 22 16C22 11 16 8 16 8Z"
                fill="#B76E79"
              />
              <circle cx="16" cy="16" r="3" fill="white" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold text-charcoal">
            Ramsha&apos;s Wedding Tracker
          </h1>
          <p className="text-sm text-muted-grey mt-1">
            Plan every detail beautifully
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}

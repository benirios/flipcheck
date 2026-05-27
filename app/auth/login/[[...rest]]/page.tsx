import { SignIn } from "@clerk/nextjs";

export default function LoginPage() {
  return (
    <div className="flex flex-col min-h-screen items-center justify-center px-6 py-16 gap-8">
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-bold tracking-[0.25em] uppercase text-[#e53935]">
          HypeChecker
        </span>
        <p className="text-[11px] text-[#333] tracking-wide">
          Know what your thrift is worth.
        </p>
      </div>
      <SignIn />
    </div>
  );
}

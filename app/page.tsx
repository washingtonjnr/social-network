"use client";

import Image from "next/image";
import { useCallback } from "react";

export default function Home() {
  const onSubmit = useCallback(() => {
    console.log("submit");
  }, []);

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 max-w-3xl flex-col items-center justify-center py-32 px-16 bg-white dark:bg-black sm:items-start">
        <Image
          className="dark:invert"
          src="/next.svg"
          alt="Next.js logo"
          width={100}
          height={20}
          priority
        />

        <h1 className="max-w-xs mt-12 mb-6 text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
          Sign In
        </h1>

        <form className="flex flex-col gap-4 text-base font-medium">
          <input
            type="email"
            id="input-email"
            className="bg-amber-50 text-black"
          />

          <input
            type="password"
            id="input-password"
            className="bg-amber-50 text-black"
          />

          <button type="submit" onSubmit={onSubmit}>
            Login
          </button>
        </form>
      </main>
    </div>
  );
}

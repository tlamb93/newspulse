import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">Story not found</h1>
      <p className="mt-2 text-sm text-zinc-500">It may have rotated out of the feed after a refresh.</p>
      <Link href="/" className="mt-6 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
        Back to NewsPulse
      </Link>
    </main>
  );
}

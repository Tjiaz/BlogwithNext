import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Code2,
  Database,
  FileText,
} from "lucide-react";
import NewsletterSignup from "@/components/home/NewsletterSignup";

export const metadata: Metadata = {
  title: "Dataset Library for Python and Data Science",
  description:
    "The AzByteGems dataset library is being prepared. Get updates as documented datasets and practical examples are published.",
  alternates: { canonical: "/datasets" },
};

const releaseDetails = [
  {
    icon: FileText,
    title: "Source and licence",
    description:
      "Where the data came from, how it was prepared, and the terms that apply to using it.",
  },
  {
    icon: Database,
    title: "A clear data dictionary",
    description:
      "File format, column descriptions, known limitations, and a small preview where possible.",
  },
  {
    icon: Code2,
    title: "A practical starting point",
    description:
      "Example code or a related tutorial to help you load the data and start exploring it.",
  },
];

export default function DatasetsPage() {
  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <header className="mx-auto mb-10 max-w-3xl text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#0a73b0] dark:text-sky-300">
            AzByteGems data library
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-100 sm:text-5xl">
            Datasets with the context you need to use them
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-gray-600 dark:text-gray-300">
            We’re preparing a library of practical datasets for Python, data
            science, and AI projects. Each release will include the details
            needed to understand the data before you use it.
          </p>
        </header>

        <section
          aria-labelledby="dataset-empty-title"
          className="mx-auto max-w-4xl rounded-2xl border border-dashed border-sky-300 bg-white p-6 shadow-sm dark:border-sky-800 dark:bg-gray-800 sm:p-10"
        >
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-[#0a73b0] dark:bg-sky-950 dark:text-sky-300">
              <Database aria-hidden="true" className="h-7 w-7" />
            </div>
            <p className="mb-2 inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200">
              0 datasets published
            </p>
            <h2
              id="dataset-empty-title"
              className="mt-3 text-2xl font-semibold text-gray-900 dark:text-gray-100"
            >
              The first dataset is on its way
            </h2>
            <p className="mt-3 text-gray-600 dark:text-gray-300">
              There aren’t any AzByteGems datasets to download yet. Subscribe
              for an email when the library’s first dataset and examples are
              ready.
            </p>
          </div>

          <div className="mx-auto mt-7 max-w-md">
            <NewsletterSignup source="dataset-library" buttonLabel="Get dataset updates" />
          </div>

          <p className="mt-5 text-center text-sm text-gray-500 dark:text-gray-400">
            Already looking for something to work on?{" "}
            <Link
              href="/blog"
              className="font-medium text-[#0a73b0] underline underline-offset-4 hover:text-sky-700 dark:text-sky-300 dark:hover:text-sky-200"
            >
              Browse the tutorials
            </Link>
            .
          </p>
        </section>

        <section className="mx-auto mt-14 max-w-5xl" aria-labelledby="release-details-title">
          <div className="mb-6 text-center">
            <h2
              id="release-details-title"
              className="text-2xl font-bold text-gray-900 dark:text-gray-100"
            >
              What each release will include
            </h2>
            <p className="mt-2 text-gray-600 dark:text-gray-300">
              Useful details to help you choose, understand, and work with a dataset.
            </p>
          </div>
          <ul className="grid gap-4 md:grid-cols-3">
            {releaseDetails.map(({ icon: Icon, title, description }) => (
              <li
                key={title}
                className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800"
              >
                <Icon aria-hidden="true" className="mb-4 h-6 w-6 text-[#0a73b0] dark:text-sky-300" />
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">{description}</p>
              </li>
            ))}
          </ul>
        </section>

        <nav
          aria-label="Related learning resources"
          className="mx-auto mt-12 flex max-w-5xl flex-col justify-between gap-4 rounded-xl bg-sky-50 p-6 dark:bg-sky-950/50 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <BookOpen aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-[#0a73b0] dark:text-sky-300" />
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">Keep learning while we build the library</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Explore practical guides and developer resources already on AzByteGems.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 sm:shrink-0">
            <Link href="/blog" className="inline-flex items-center gap-1 font-semibold text-[#0a73b0] hover:underline dark:text-sky-300">
              Tutorials <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href="/resources" className="inline-flex items-center gap-1 font-semibold text-[#0a73b0] hover:underline dark:text-sky-300">
              Resources <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </div>
    </main>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap flex min-h-[90svh] flex-col items-start justify-center pt-24">
      <h1 className="display max-w-[12ch] text-d1">This plot doesn&rsquo;t exist</h1>
      <p className="mt-6 max-w-[44ch] text-lead">The page may have moved when the site was rebuilt. Everything on sale is one click away.</p>
      <Link href="/projects" className="btn btn-ink mt-8">See all projects</Link>
    </section>
  );
}

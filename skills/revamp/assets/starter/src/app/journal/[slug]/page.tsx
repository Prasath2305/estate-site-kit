import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import BookBand from "@/components/BookBand";
import { journal } from "@/data/journal";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => journal.map((j) => ({ slug: j.slug }));
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return journal.find((j) => j.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const j = await find(props);
  return j ? { title: j.title, description: j.summary, openGraph: { type: "article", images: [j.image], publishedTime: j.date } } : {};
}

export default async function Article(props: Props) {
  const j = await find(props);
  if (!j) notFound();
  const next = journal[(journal.indexOf(j) + 1) % journal.length];
  return (
    <>
      <article className="wrap pb-28 pt-36 lg:pt-48">
        <h1 className="display max-w-[20ch] text-d2">{j.title}</h1>
        <p className="mt-6 max-w-[60ch] text-lead text-slate">{j.summary}</p>
        <time dateTime={j.date} className="mt-3 block text-slate">
          {new Date(j.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
        </time>
        <Image src={j.image} alt="" width={1376} height={768} priority sizes="100vw" className="mt-10 w-full" />
        <div className="mx-auto mt-14 max-w-[66ch] space-y-6 text-[1.14rem] leading-[1.8]">
          {j.body.map((b) => <p key={b.slice(0, 40)}>{b}</p>)}
          <p className="pt-8">Next: <Link className="link" href={`/journal/${next.slug}`}>{next.title}</Link></p>
        </div>
      </article>
      <BookBand />
    </>
  );
}

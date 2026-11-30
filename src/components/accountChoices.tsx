import Link from "next/link";
import PageFrame from "@/components/pageFrame";

export type AccountChoice = {
  href: string;
  label: string;
  detail: string;
};

export default function AccountChoices({
  eyebrow,
  title,
  description,
  choices,
}: {
  eyebrow: string;
  title: string;
  description: string;
  choices: AccountChoice[];
}) {
  return (
    <PageFrame eyebrow={eyebrow} title={title} description={description}>
      <ul className="grid gap-4 md:grid-cols-2">
        {choices.map((choice) => (
          <li key={choice.href}>
            <Link
              href={choice.href}
              className="flex h-full flex-col justify-between rounded-[28px] bg-white p-5 hover:bg-loop-sage"
            >
              <span>
                <span className="block font-serif text-2xl">{choice.label}</span>
                <span className="mt-2 block text-sm text-loop-green">{choice.detail}</span>
              </span>
              <span className="mt-6 inline-flex w-fit rounded-full bg-loop-green-dark px-5 py-3 text-sm font-semibold text-white">
                Continue
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PageFrame>
  );
}

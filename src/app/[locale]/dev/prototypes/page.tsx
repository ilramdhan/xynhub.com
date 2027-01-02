import { redirect } from "next/navigation";

// The variant pages check APP_ENV.
export default async function PrototypesPage({ params }: PageProps<"/[locale]/dev/prototypes">) {
  redirect(`/${(await params).locale}/dev/prototypes/bedah`);
}

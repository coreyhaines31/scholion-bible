import { notFound, redirect } from "next/navigation";

export default function BrandReview() {
  if (process.env.VERCEL_ENV === "production") notFound();
  redirect("/brand-review/round-three?concept=colophon");
}

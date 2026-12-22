import { Star } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useLoad } from "../hooks/useLoad";
import { usePaged } from "../hooks/usePaged";
import { shortDate } from "../lib/events";
import { call } from "../lib/records";
import { useSession } from "../lib/session";
import { readForm } from "../lib/submit";
import { supabase } from "../lib/supabase";
import { FormProblem } from "./Form";
import { Pager } from "./Paged";
import { Button } from "./ui/Button";
import { Options, SelectField, TextArea } from "./ui/Field";
import { Section } from "./ui/Section";

interface Review {
  id: string;
  display_name: string;
  rating: number;
  body: string | null;
  created_at: string;
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={16} aria-hidden="true" className={star <= rating ? "fill-gold text-gold" : "text-line"} />
      ))}
    </span>
  );
}

const RATINGS = { "5": "5 – Excellent", "4": "4 – Good", "3": "3 – Fair", "2": "2 – Poor", "1": "1 – Very poor" };

export function Reviews({ productId }: { productId: string }) {
  const { session } = useSession();
  const user = session?.user.id ?? "";
  const [problem, setProblem] = useState<string | null>(null);
  const reviews = usePaged<Review>(
    `reviews:${productId}`,
    (from, to) =>
      supabase
        .from("reviews")
        .select("id, display_name, rating, body, created_at")
        .eq("product_id", productId)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    { size: 10, param: "reviews" },
  );
  // Counted over every review, not only the ones on this page.
  const rating = useLoad(`rating:${productId}`, async () =>
    (await call<{ count: number; average: number | null }>("product_rating", { p_product: productId })).data,
  );
  const state = useLoad(`review-state:${user}:${productId}`, async () =>
    user ? (await call<string>("review_state", { p_product: productId })).data : null,
  );

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = readForm(event.currentTarget);
    const { error } = await call("submit_review", {
      p_product: productId,
      p_rating: Number(values.rating),
      p_body: values.body,
    });
    setProblem(error);
    if (!error) state.reload();
  };

  const list = reviews.data ?? [];
  const average = rating.data?.average;
  return (
    <Section tone="ivory" eyebrow="Reviews" title={average ? `${average.toFixed(1)} out of 5` : "Customer reviews"}>
      {!!rating.data?.count && <p className="text-sm text-muted">From {rating.data.count} {rating.data.count === 1 ? "review" : "reviews"}</p>}
      {reviews.status === "ready" && reviews.page === 0 && list.length === 0 && <p className="text-muted">There are no reviews yet. Only people who bought this item can review it.</p>}
      {list.map((review) => (
        <article key={review.id} className="flex flex-col gap-2 rounded-lg border border-line bg-white p-5">
          <Stars rating={review.rating} />
          {review.body && <p className="text-sm leading-[22px] whitespace-pre-line text-muted">{review.body}</p>}
          <p className="text-xs text-muted">{review.display_name} · Verified purchase · {shortDate(new Date(review.created_at))}</p>
        </article>
      ))}
      <Pager page={reviews.page} more={reviews.more} busy={reviews.busy} onPage={reviews.go} />
      {state.data === "done" && <p className="text-sm text-muted">Thank you for your review. New reviews appear once approved.</p>}
      {state.data === "allowed" && (
        <form onSubmit={send} className="flex max-w-xl flex-col gap-4 rounded-lg border border-line bg-white p-5">
          <h3 className="text-lg font-semibold">Write a review</h3>
          <SelectField label="Rating" name="rating" defaultValue="5"><Options values={RATINGS} /></SelectField>
          <TextArea label="Your review (optional)" name="body" maxLength={2000} hint="Shown with your first name once approved." />
          <FormProblem message={problem} />
          <div><Button type="submit">Send review</Button></div>
        </form>
      )}
    </Section>
  );
}

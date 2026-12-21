import { createFileRoute, notFound } from "@tanstack/react-router";
import { pageMeta } from "@/lib/seo";
import { WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/brand";

const POLICIES = {
  privacy: {
    title: "Privacy policy",
    sections: [
      ["Information used for your order", "When you contact ONIKAZE or place an order, you may provide your name, contact details, delivery address and order details. These details are used to respond to your request and arrange your order and delivery."],
      ["Your requests", "Contact ONIKAZE to request access to, correction of or deletion of your information. Information that must be retained to meet applicable legal obligations may not be immediately deleted."],
      ["Details pending confirmation", "This draft still needs the business address, service providers, retention periods and applicable privacy requirements confirmed before it is final."],
    ],
  },
  terms: {
    title: "Terms of service",
    sections: [
      ["About ONIKAZE", "ONIKAZE offers sneakers and streetwear shipped from China. Products described as 1:1 are replicas, not official products of the brands shown."],
      ["Ordering", "The bag sends an order request, not a completed payment. Availability, size, price, shipping costs and payment arrangements must be confirmed with ONIKAZE before payment."],
      ["Shipping", "Quality-control photos are provided before dispatch. The advertised delivery estimate is 7–15 business days after dispatch; customs and carrier delays may affect delivery. Ask about any import charges before ordering."],
      ["Your rights", "Nothing in these terms excludes rights that cannot be excluded under applicable consumer law."],
      ["Details pending confirmation", "The business address and complete sale conditions must be confirmed before this draft is final."],
    ],
  },
  returns: {
    title: "Returns & refunds",
    sections: [
      ["Contact us about your order", "If an item arrives damaged, incorrect or has another issue, contact ONIKAZE with your order details and photos so the issue can be reviewed. Keep the item and packaging while discussing the next steps."],
      ["Refunds require a return", "You must send the parcel back to ONIKAZE to receive a refund, except where applicable law requires otherwise."],
      ["Return instructions", "Contact ONIKAZE for the correct return address before sending an item. The return window, eligibility, return shipping costs and refund timing are awaiting confirmation by the seller."],
      ["Your rights", "This draft does not remove any mandatory rights under applicable consumer law. It is not a confirmed no-returns policy."],
    ],
  },
} as const;

function policyFor(key: string) {
  if (key === "privacy" || key === "terms" || key === "returns") return POLICIES[key];
  throw notFound();
}

export const Route = createFileRoute("/policies/$policy")({
  loader: ({ params }) => policyFor(params.policy),
  head: ({ loaderData }) => ({ meta: pageMeta(loaderData?.title ?? "Policies", "ONIKAZE policy drafts: ordering, privacy, returns and refunds for products shipped from China.", { noindex: true }) }),
  errorComponent: () => <p className="p-10">This policy could not be loaded.</p>,
  notFoundComponent: () => <p className="p-10">Policy not found.</p>,
  component: PolicyPage,
});

function PolicyPage() {
  const policy = Route.useLoaderData();
  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl">{policy.title}</h1>
      <p className="my-6 rounded-md border border-border bg-muted p-4 text-sm">Draft — business details and policy terms are awaiting confirmation by ONIKAZE.</p>
      <div className="space-y-6">
        {policy.sections.map(([title, text]) => <section key={title}><h2 className="mb-2 font-semibold">{title}</h2><p className="text-sm leading-relaxed text-muted-foreground">{text}</p></section>)}
      </div>
      <p className="mt-8 text-sm">ONIKAZE · China · <a href="mailto:mtsvsn6@gmail.com" className="underline">mtsvsn6@gmail.com</a></p>
      <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-whatsapp">Contact ONIKAZE on WhatsApp · {WHATSAPP_DISPLAY}</a>
    </article>
  );
}

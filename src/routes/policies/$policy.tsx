import { createFileRoute, notFound } from "@tanstack/react-router";
import { pageMeta } from "@/lib/seo";
import { WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/brand";

const POLICIES = {
  customs: {
    title: "Customs & import policy",
    sections: [
      ["International orders shipped from China", "ONIKAZE ships orders from China to international destinations. An international shipment may be subject to import formalities, document checks, physical inspection and charges imposed at the destination. These procedures are separate from placing an order with ONIKAZE. A parcel being dispatched, receiving a tracking number or reaching the destination country does not guarantee that customs will release it. This policy explains the intended allocation of customs-related costs between ONIKAZE and the buyer; it does not bind customs authorities or override applicable law."],
      ["The buyer’s responsibility before ordering", "Before placing an order, the buyer should check whether the goods may legally be imported into their destination country and what documentation, declarations or permissions may be required. Products described on this site as 1:1 are replicas, not official products of the brands displayed. This distinction is important: rules concerning trademarks and replica goods may affect whether a shipment can be admitted. If you are uncertain, obtain information from the destination customs authority or a qualified adviser before paying. ONIKAZE does not promise that any particular product will pass customs."],
      ["Import duties, taxes and clearance charges", "Subject to mandatory applicable law and any different written agreement made before payment, the buyer is responsible for import duties, import taxes, VAT or similar destination taxes, customs clearance charges and carrier or broker charges associated with importing the order. Do not assume that an item price or an international shipping charge includes these amounts. Ask ONIKAZE before payment which charges, if any, are included in your quote. Amounts assessed by an authority or carrier are not fixed by this policy and may differ between destinations and shipments."],
      ["Inspections, holds and additional costs", "A parcel may be delayed or held while an authority reviews its contents, value, documentation or admissibility. Where lawfully assessed and attributable to the buyer’s import obligations, inspection charges, handling charges, storage fees, brokerage costs and other customs-related expenses are payable by the buyer. ONIKAZE does not undertake to advance or reimburse these amounts solely because the parcel has been inspected or held. This allocation does not make the buyer responsible for a charge that applicable law requires ONIKAZE to bear, or for loss caused by ONIKAZE’s own breach of its obligations."],
      ["If a parcel is seized or confiscated", "If customs or another competent authority seizes, confiscates or refuses to release a parcel for any reason, the buyer bears the lawfully imposed customs and seizure-related charges to the extent permitted by applicable law. This may include charges connected with inspection, storage, handling, an authorised return or disposal, where such charges are actually assessed and legally payable by the buyer. ONIKAZE does not offer an automatic reimbursement of these charges simply because a seizure occurs. The authority’s stated reason, the applicable rules and the circumstances of the order must be reviewed; this policy is not a blanket transfer of every possible liability to the buyer."],
      ["What to do when you receive a customs notice", "Read any notice from customs, the carrier or a broker carefully and respond within the deadline stated in that notice. Contact ONIKAZE promptly with your order reference, tracking number and a copy of the relevant notice, removing unrelated sensitive information. We can review the information you provide and discuss available order documents and possible next steps. Do not ignore a notice on the assumption that ONIKAZE can resolve it automatically. Any request for review, appeal, release or return must follow the authority’s procedure; ONIKAZE cannot guarantee its outcome."],
      ["Accurate information and lawful procedures", "The buyer must provide accurate delivery and contact information and respond honestly to lawful requests connected with the import. Do not request false invoices, inaccurate values, misleading descriptions or other documents intended to bypass customs controls. Any documents supplied for an order must reflect the transaction accurately. Nothing in this policy authorises unlawful importation, avoidance of taxes, concealment of goods or interference with an inspection. If an authority requests information that you do not understand, seek clarification from that authority or a qualified adviser rather than submitting an inaccurate response."],
      ["Refused delivery, unpaid charges and return to sender", "If a parcel cannot be delivered because the buyer refuses delivery, does not complete required clearance steps or does not pay charges they are legally responsible for, additional costs may arise. Subject to applicable law, actual return shipping, storage, handling and other relevant expenses attributable to that failure are the buyer’s responsibility. Contact ONIKAZE before arranging a return. A tracking status such as ‘return to sender’ does not establish that the parcel has been received back, that a refund is due or that a particular deduction is permitted; those matters require review of the facts and applicable rights."],
      ["Refunds, replacement orders and seized goods", "A customs hold or seizure does not by itself create a promise from ONIKAZE to send a free replacement or reimburse the order, shipping or customs costs. Equally, this policy does not automatically remove any refund, replacement or other remedy that the buyer is entitled to under applicable law or an express written agreement. ONIKAZE’s stated return rule requires the parcel to be sent back to obtain a refund, except where applicable law requires otherwise. If a seizure prevents a return, contact ONIKAZE with the authority’s notice so the situation can be reviewed; do not assume either an automatic refund or an automatic loss of all rights."],
      ["Delivery estimates and authority decisions", "The advertised shipping estimate is an estimate, not a guarantee of customs processing time. Inspection, a request for documents, a dispute or another authority decision may extend the time before a parcel is released or returned. ONIKAZE cannot instruct customs to release a parcel or guarantee that an appeal will succeed. Any compensation or remedy for a delay must be assessed under the order agreement and applicable law. A delivery estimate should not be treated as a promise that an international parcel will be admitted without inspection or extra costs."],
      ["Mandatory rights and seller responsibility", "All cost allocations and limitations in this policy apply only to the extent permitted by applicable law. Nothing here excludes mandatory consumer rights, legal remedies or responsibility that cannot lawfully be excluded. In particular, ONIKAZE does not use this policy to disclaim responsibility for its own unlawful conduct, inaccurate documents, failure to meet an applicable obligation or another breach for which it is legally responsible. Reading this page does not by itself establish a legally effective waiver or agreement. Applicable rights and the terms actually agreed for the order remain relevant."],
      ["Contact ONIKAZE before payment", "If you have questions about customs costs, admissibility, a seizure notice or how this policy applies to your destination, contact ONIKAZE at mtsvsn6@gmail.com or through our WhatsApp number before payment where possible. Keep the written order confirmation and any customs correspondence. This policy is a draft for review alongside ONIKAZE’s complete sale conditions; it is not country-specific legal advice or a guarantee of customs clearance."],
    ],
  },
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
  if (key === "privacy" || key === "terms" || key === "returns" || key === "customs") return POLICIES[key];
  throw notFound();
}

export const Route = createFileRoute("/policies/$policy")({
  loader: ({ params }) => policyFor(params.policy),
  head: ({ loaderData }) => ({ meta: pageMeta(loaderData?.title ?? "Policies", "ONIKAZE policies for orders shipped from China: customs, import charges, seizure-related costs, privacy, returns and refunds.", { noindex: true }) }),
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

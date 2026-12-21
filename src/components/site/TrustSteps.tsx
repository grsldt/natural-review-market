const STEPS = [
  { n: "01", t: "Choose & message", d: "Pick your items, add them to your bag and send the order to us on WhatsApp." },
  { n: "02", t: "Quality check", d: "We inspect every piece in our China warehouse and send you real QC photos before shipping." },
  { n: "03", t: "Shipped from China", d: "Your parcel leaves our warehouse with insured express shipping and a tracking number." },
  { n: "04", t: "Delivered", d: "Most orders arrive in 7–15 business days. Track it anytime from your phone." },
];

export function TrustSteps() {
  return (
    <div className="grid gap-px bg-border md:grid-cols-4">
      {STEPS.map((s) => (
        <div key={s.n} className="bg-background p-3">
          <p className="font-display text-base text-primary">{s.n}</p>
          <h3 className="mt-1 font-display text-sm">{s.t}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{s.d.split("WhatsApp").map((part, i) => <span key={i}>{i > 0 && <span className="text-whatsapp">WhatsApp</span>}{part}</span>)}</p>
        </div>
      ))}
    </div>
  );
}

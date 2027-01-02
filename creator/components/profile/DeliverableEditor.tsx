"use client";

import type { ServiceItem } from "@/lib/types";

export default function DeliverableEditor({
  services,
  ratesHidden,
  sectionHidden,
  onChange,
  onRatesHidden,
  onSectionHidden,
}: {
  services: ServiceItem[];
  ratesHidden: boolean;
  sectionHidden: boolean;
  onChange: (services: ServiceItem[]) => void;
  onRatesHidden: (hidden: boolean) => void;
  onSectionHidden: (hidden: boolean) => void;
}) {
  function update(index: number, partial: Partial<ServiceItem>) {
    onChange(services.map((item, i) => (i === index ? { ...item, ...partial } : item)));
  }
  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= services.length) return;
    const next = [...services];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }
  return (
    <div className="editor-stack">
      <label className="check-row">
        <input type="checkbox" checked={ratesHidden} onChange={(e) => onRatesHidden(e.target.checked)} />
        Hide all rates
      </label>
      <label className="check-row">
        <input type="checkbox" checked={sectionHidden} onChange={(e) => onSectionHidden(e.target.checked)} />
        Hide the deliverables section
      </label>
      {services.map((item, index) => (
        <div className="link-card" key={item.id}>
          <label className="field-label">Title<input className="field" value={item.name} onChange={(e) => update(index, { name: e.target.value })} /></label>
          <label className="field-label">Description<textarea className="field" rows={3} value={item.description || ""} onChange={(e) => update(index, { description: e.target.value })} /></label>
          <label className="field-label">Format<input className="field" value={item.format || ""} onChange={(e) => update(index, { format: e.target.value })} /></label>
          <label className="field-label">Usage rights<input className="field" value={item.usageRights || ""} onChange={(e) => update(index, { usageRights: e.target.value })} /></label>
          <label className="field-label">Turnaround<input className="field" value={item.turnaround || ""} onChange={(e) => update(index, { turnaround: e.target.value })} /></label>
          <label className="field-label">Price<input className="field" type="number" value={item.startingPrice ?? ""} onChange={(e) => update(index, { startingPrice: e.target.value ? Number(e.target.value) : null })} /></label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={item.rateVisibility === "show_price"}
              onChange={(e) => update(index, { rateVisibility: e.target.checked ? "show_price" : "on_request" })}
            />
            Show price
          </label>
          <div className="link-card-fields">
            <button className="quiet" type="button" onClick={() => move(index, -1)}>Up</button>
            <button className="quiet" type="button" onClick={() => move(index, 1)}>Down</button>
            <button className="quiet" type="button" onClick={() => onChange(services.filter((_, i) => i !== index))}>Remove</button>
          </div>
        </div>
      ))}
      <button
        className="cp-ghost"
        type="button"
        onClick={() => onChange([...services, { id: crypto.randomUUID(), name: "New deliverable", rateVisibility: "on_request", group: "ugc", visible: true }])}
      >
        Add deliverable
      </button>
    </div>
  );
}

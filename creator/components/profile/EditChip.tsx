"use client";

import { Pencil } from "lucide-react";

export default function EditChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="edit-chip" type="button" onClick={onClick}>
      <Pencil size={14} strokeWidth={1.75} />
      {label}
    </button>
  );
}

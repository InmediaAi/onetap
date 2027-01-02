"use client";

export default function EditChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="edit-chip" type="button" onClick={onClick}>
      {label}
    </button>
  );
}

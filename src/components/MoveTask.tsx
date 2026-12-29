import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const addDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const n = new Date(y, m - 1, d + 1);
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
};

export function MoveTask({ label, from, onMove }: { label: string; from: string; onMove: (date: string) => void }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");

  if (!open)
    return (
      <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <Button size="sm" variant="outline" onClick={() => onMove(addDay(from))}>Next day</Button>
      <Input type="date" aria-label="Move to date" className="w-40" value={date} onChange={(e) => setDate(e.target.value)} />
      <Button size="sm" disabled={!date || date === from} onClick={() => onMove(date)}>Move</Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    </div>
  );
}

"use client";
import { Button } from "@/components/button";
import { EmptyState, Sheet } from "@/components/sheet";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <Sheet title="Halaman ini gagal dimuat">
      <EmptyState title="Ada gangguan di Knobase" action={<Button onClick={reset}>Coba lagi</Button>}>
        Datamu tidak berubah. Kalau masih gagal, tunggu beberapa menit lalu coba lagi.
      </EmptyState>
    </Sheet>
  );
}

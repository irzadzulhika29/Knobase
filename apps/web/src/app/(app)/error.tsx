"use client";
import { Button } from "@/components/button";
import { EmptyState, Sheet } from "@/components/sheet";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <Sheet title="Halaman ini gagal dimuat">
      <EmptyState title="Ada gangguan di server" action={<Button onClick={reset}>Coba lagi</Button>}>
        Datamu tidak berubah. Kalau masih gagal, pastikan database berjalan.
      </EmptyState>
    </Sheet>
  );
}

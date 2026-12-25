import { ButtonLink } from "@/components/button";
import { EmptyState, Sheet } from "@/components/sheet";

export default function NotFound() {
  return (
    <Sheet title="Halaman tidak ditemukan">
      <EmptyState title="Alamat ini tidak ada" action={<ButtonLink href="/projects">Lihat semua project</ButtonLink>}>
        Project ini mungkin sudah dihapus, atau kamu masuk dengan akun yang berbeda.
      </EmptyState>
    </Sheet>
  );
}

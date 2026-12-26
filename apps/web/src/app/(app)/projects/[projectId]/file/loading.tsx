import { Card } from "@/components/card";
import { ActionBones, Loading, TableBones } from "@/components/skeleton";

export default function FilesLoading() {
  return (
    <Loading title="File" description="Bot hanya menjawab dari file di sini." actions={<ActionBones search />}>
      <Card className="overflow-clip pb-3">
        <TableBones heads={["Nama file", "Status", "Tanggal", "Ukuran"]} />
      </Card>
    </Loading>
  );
}

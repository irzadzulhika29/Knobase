import { Card } from "@/components/card";
import { Loading, SegmentBones, TableBones } from "@/components/skeleton";

export default function ConversationsLoading() {
  return (
    <Loading title="Percakapan" actions={<SegmentBones widths={["w-20", "w-36"]} />}>
      <Card className="overflow-clip pb-3">
        <TableBones heads={["Pertanyaan pertama", "Channel", "Pesan", "Terakhir"]} />
      </Card>
    </Loading>
  );
}

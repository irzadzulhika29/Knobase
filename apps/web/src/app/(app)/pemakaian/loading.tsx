import { nextReset } from "@knobase/core/quota";
import { Card } from "@/components/card";
import { Bone, Loading, TableBones } from "@/components/skeleton";
import { formatDate } from "@/lib/format";

export default function UsageLoading() {
  return (
    <Loading title="Pemakaian" description={`Kuota kembali penuh ${formatDate(nextReset())}.`}>
      <Card className="overflow-clip pb-3">
        <div className="border-b border-line px-5 py-6 md:px-6">
          <Bone className="mb-3 h-10 w-64 max-w-full" />
          <Bone className="h-2" />
        </div>
        <TableBones heads={["Project", "Balasan", "Kredit"]} rows={3} />
      </Card>
      <Card className="p-6">
        <Bone className="h-7 w-44" />
        <Bone className="mt-5 h-5 w-64 max-w-full" />
      </Card>
    </Loading>
  );
}

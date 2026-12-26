import { Card } from "@/components/card";
import { SheetBody } from "@/components/sheet";
import { Bone, Loading } from "@/components/skeleton";

export default function ConversationLoading() {
  return (
    <Loading title="Isi percakapan" description={<Bone className="h-[1lh] w-52" />} back={{ label: "Semua percakapan" }}>
      <Card className="overflow-clip pb-3">
        <SheetBody className="max-w-3xl space-y-4">
          <Bone className="ml-auto h-11 w-2/5 rounded-2xl!" />
          <Bone className="h-24 w-4/5 rounded-2xl!" />
          <Bone className="ml-auto h-11 w-1/3 rounded-2xl!" />
          <Bone className="h-16 w-3/5 rounded-2xl!" />
        </SheetBody>
      </Card>
    </Loading>
  );
}

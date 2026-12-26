import { Card } from "@/components/card";
import { SheetBody } from "@/components/sheet";
import { Bone, FieldBone, Loading } from "@/components/skeleton";

export default function SettingsLoading() {
  return (
    <Loading title="Pengaturan">
      <Card className="overflow-clip pb-3">
        <SheetBody className="max-w-2xl space-y-4">
          <Bone className="h-7 w-32" />
          <FieldBone />
          <Bone className="h-11 w-36 rounded-xl!" />
          <Bone className="mt-14 h-7 w-32" />
          <FieldBone />
          <FieldBone />
        </SheetBody>
      </Card>
    </Loading>
  );
}

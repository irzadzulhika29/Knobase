import { Card } from "@/components/card";
import { Bone, Loading, SegmentBones } from "@/components/skeleton";
import { PATHS_LAYOUT } from "./paths";

export default function InstallLoading() {
  return (
    <Loading title="API & Pemasangan" actions={<SegmentBones widths={["sm:w-40", "sm:w-36", "sm:w-28", "sm:w-28"]} className={PATHS_LAYOUT} />}>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="overflow-clip pb-6">
          {["w-64", "w-36", "w-44"].map((width) => (
            <div key={width} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-line px-5 py-6 first:border-0 md:gap-x-4 md:px-6">
              <Bone className="size-8" />
              <div>
                <Bone className={`mt-1 h-6 max-w-full ${width}`} />
                <Bone className="mt-3 h-4 max-w-[65ch]" />
                <Bone className="mt-5 h-11 max-w-xl rounded-xl!" />
              </div>
            </div>
          ))}
        </Card>
        <Card className="p-5 md:p-6">
          <Bone className="mb-4 h-7 w-28" />
          <Bone className="h-[440px] rounded-2xl!" />
        </Card>
      </div>
    </Loading>
  );
}

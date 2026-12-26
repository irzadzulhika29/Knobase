import { Card } from "@/components/card";
import { ActionBones, Bone, Loading } from "@/components/skeleton";

const Stat = () => (
  <Card className="p-4 sm:p-5">
    <div className="flex flex-col gap-2.5 @5xl:flex-row @5xl:items-center">
      <Bone className="size-10 rounded-xl!" />
      <Bone className="my-1 h-4 w-24" />
    </div>
    <Bone className="mt-3 h-8 w-16" />
    <Bone className="mt-2 h-4 w-28 max-w-full" />
  </Card>
);

const Recent = () => (
  <Card className="p-6">
    <Bone className="h-7 w-44" />
    <div className="mt-6 space-y-6">
      {["w-56", "w-40", "w-48"].map((width) => (
        <div key={width} className="flex gap-3">
          <Bone className="size-10 shrink-0 rounded-xl!" />
          <div className="min-w-0 grow space-y-2">
            <Bone className={`h-4 max-w-full ${width}`} />
            <Bone className="h-3.5 w-32" />
          </div>
        </div>
      ))}
    </div>
  </Card>
);

export default function OverviewLoading() {
  return (
    <Loading title="Ringkasan" actions={<ActionBones />} className="@container">
      <div className="grid gap-3 sm:gap-4 @2xl:grid-cols-2 @2xl:gap-6">
        <div className="grid grid-cols-2 grid-rows-[1fr_auto] gap-3 sm:gap-4">
          <Card className="col-span-2 p-5 sm:p-6">
            <Bone className="h-10 w-44" />
            <Bone className="mt-4 h-12 w-56" />
          </Card>
          <Stat />
          <Stat />
        </div>
        <Card className="p-6">
          <Bone className="h-7 w-28" />
          <Bone className="mt-2 h-4 w-36" />
          <Bone className="mt-6 h-64" />
        </Card>
      </div>
      <div className="grid gap-6 @2xl:grid-cols-2">
        <Recent />
        <Recent />
      </div>
    </Loading>
  );
}

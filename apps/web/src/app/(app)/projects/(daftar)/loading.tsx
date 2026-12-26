import { Card } from "@/components/card";
import { ActionBones, Bone, Loading } from "@/components/skeleton";

export default function ProjectsLoading() {
  return (
    <Loading title="Semua project" actions={<ActionBones />}>
      <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
        {["w-40", "w-32", "w-44"].map((width) => (
          <Card key={width} className="p-6">
            <div className="flex items-center gap-3">
              <Bone className="size-10 rounded-xl!" />
              <Bone className={`h-5 ${width}`} />
            </div>
            <Bone className="mt-5 h-8 w-20" />
            <Bone className="mt-4 h-5 w-48 max-w-full" />
          </Card>
        ))}
      </div>
    </Loading>
  );
}

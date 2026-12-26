import { Card } from "@/components/card";
import { SheetBody } from "@/components/sheet";
import { Bone, ChatBones, FieldBone, Loading } from "@/components/skeleton";

export default function PersonaLoading() {
  return (
    <Loading title="Persona" description="Isi jawaban selalu diambil dari file.">
      <div className="flex items-start gap-6">
        <Card className="min-w-0 grow">
          <SheetBody className="max-w-3xl space-y-6 md:pt-6">
            <div>
              <Bone className="mt-1 mb-2.5 h-3.5 w-16" />
              <div className="flex gap-3">
                {[1, 2, 3].map((item) => (
                  <Bone key={item} className="size-20 rounded-2xl!" />
                ))}
              </div>
            </div>
            <FieldBone />
            <FieldBone className="h-36" />
            <FieldBone className="h-14" />
            <FieldBone className="h-40" />
          </SheetBody>
        </Card>
        <div className="hidden h-[max(440px,calc(100dvh-14.5rem))] w-[340px] shrink-0 xl:flex 2xl:w-[380px]">
          <ChatBones className="w-full" />
        </div>
      </div>
    </Loading>
  );
}

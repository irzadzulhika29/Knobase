import { ChatBones, Loading } from "@/components/skeleton";

export default function PlaygroundLoading() {
  return (
    <Loading
      title="Playground"
      description="Tanyakan hal yang biasa ditanyakan pelanggan, termasuk yang tidak ada di file."
      className="fit-screen min-h-0 grow"
    >
      <ChatBones className="grow" />
    </Loading>
  );
}

import { LoaderCircle } from "@/components/icons";

export default function Loader() {
  return (
    <div className="flex h-full items-center justify-center pt-8">
      <LoaderCircle animated="spin" size={24} />
    </div>
  );
}

import { Scissors } from "lucide-react";

export default function Loading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
      <div className="relative flex items-center justify-center w-20 h-20 bg-muted rounded-full">
        <Scissors className="w-10 h-10 text-primary animate-spin" style={{ animationDuration: "3s" }} />
      </div>
      <p className="text-muted-foreground text-sm tracking-widest uppercase animate-pulse">Stitching your experience...</p>
    </div>
  );
}

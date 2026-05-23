import Link from 'next/link';
import { Scissors } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <div className="relative mb-8">
        <Scissors className="w-24 h-24 text-muted-foreground/50 -rotate-45" />
      </div>
      <h2 className="text-4xl font-bold mb-4 font-serif">A Snag in the Thread</h2>
      <p className="text-muted-foreground max-w-md mb-8">
        We couldn&apos;t find the page you&apos;re looking for. It might have been unstitched or moved to a different collection.
      </p>
      <Link href="/">
        <Button size="lg">
          Return Home
        </Button>
      </Link>
    </div>
  );
}

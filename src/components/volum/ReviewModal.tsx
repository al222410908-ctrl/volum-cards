import { ExternalLink, Star } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { reviewUrl } from "@/lib/businesses";
import { cn } from "@/lib/utils";

export function ReviewModal({
  open,
  onOpenChange,
  venue,
  reward,
  placeId,
  onReviewClick,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  venue: string;
  reward: string;
  placeId: string;
  onReviewClick?: () => void;
}) {
  const [hover, setHover] = useState(5);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm gap-0 overflow-hidden rounded-2xl border-hairline bg-graphite p-0">
        <div className="border-b border-hairline px-6 pb-5 pt-6">
          <span className="label-mono text-gold">Premio canjeado</span>
          <DialogTitle className="display mt-2 text-3xl">
            ¡Disfruta tu {reward.toLowerCase()}!
          </DialogTitle>
          <DialogDescription className="mt-2">
            ¿Te gustó {venue}? Una reseña de 30 segundos ayuda muchísimo al equipo.
          </DialogDescription>
        </div>
        <div className="px-6 py-6">
          <div className="flex justify-between" onMouseLeave={() => setHover(5)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onMouseEnter={() => setHover(n)}
                aria-label={`${n} estrellas`}
                className="press grid size-12 place-items-center rounded-lg border border-hairline bg-obsidian"
              >
                <Star
                  className={cn(
                    "size-6",
                    n <= hover ? "fill-gold text-gold" : "text-muted-foreground",
                  )}
                />
              </button>
            ))}
          </div>
          <Button asChild variant="plate" size="lg" className="mt-5 w-full">
            <a
              href={reviewUrl(placeId)}
              target="_blank"
              rel="noreferrer"
              onClick={() => onReviewClick?.()}
            >
              Calificar en Google Maps <ExternalLink />
            </a>
          </Button>
          <p className="label-mono mt-4 text-center !normal-case !tracking-normal">
            La reseña es voluntaria y no condiciona tu premio.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

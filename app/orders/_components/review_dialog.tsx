"use client";

import { FormEvent, useState } from "react";
import { Loader2Icon, StarIcon } from "lucide-react";
import { signIn } from "next-auth/react";
import { reviewRestaurant } from "@/app/_actions/review";
import { Button } from "@/app/_components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/app/_components/ui/dialog";
import { MAX_REVIEW_COMMENT_LENGTH } from "@/app/_lib/review";
import { cn } from "@/app/_lib/utils";
import { SavedReview } from "@/app/_types/Order/OrderItem";

const RATINGS = [1, 2, 3, 4, 5];
const REVIEW_ERROR_MESSAGE =
  "Não foi possível salvar a avaliação. Tente novamente.";

interface ReviewDialogProps {
  restaurantId: string;
  restaurantName: string;
  review: SavedReview | null;
}

/** Lets the user rate a restaurant from a finished order, or change the rating they gave. */
const ReviewDialog = ({
  restaurantId,
  restaurantName,
  review,
}: ReviewDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setRating(review?.rating ?? 0);
      setComment(review?.comment ?? "");
      setErrorMessage(null);
    }
    setIsOpen(open);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const result = await reviewRestaurant({ restaurantId, rating, comment });

      if (result.ok) setIsOpen(false);
      else if (result.error === "UNAUTHENTICATED") signIn();
      else setErrorMessage(REVIEW_ERROR_MESSAGE);
    } catch {
      setErrorMessage(REVIEW_ERROR_MESSAGE);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant={"ghost"} className="gap-1 px-2">
          {review && (
            <>
              <StarIcon size={16} fill="#ffd900" strokeWidth={0} />
              <span className="font-semibold">{review.rating}</span>
            </>
          )}
          <span className="font-semibold text-primary">
            {review ? "Editar avaliação" : "Avaliar restaurante"}
          </span>
        </Button>
      </DialogTrigger>

      <DialogContent className="w-[90%] rounded-2xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogTitle className="text-lg">
            Avaliar {restaurantName}
          </DialogTitle>

          <div className="flex justify-center gap-2">
            {RATINGS.map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`Nota ${value}`}
                aria-pressed={rating === value}
                onClick={() => setRating(value)}
                className="transition-transform hover:scale-110"
              >
                <StarIcon
                  size={36}
                  strokeWidth={1}
                  className={cn(
                    "text-gray-400",
                    value <= rating && "fill-[#ffd900] text-[#ffd900]",
                  )}
                />
              </button>
            ))}
          </div>

          <textarea
            aria-label="Comentário (opcional)"
            placeholder="Conte como foi seu pedido (opcional)"
            value={comment}
            maxLength={MAX_REVIEW_COMMENT_LENGTH}
            onChange={(event) => setComment(event.target.value)}
            className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          {errorMessage && (
            <p role="alert" className="text-center text-sm text-destructive">
              {errorMessage}
            </p>
          )}

          <Button type="submit" disabled={rating === 0 || isSaving}>
            {isSaving && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
            Enviar avaliação
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ReviewDialog;

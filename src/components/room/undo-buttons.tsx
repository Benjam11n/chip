import { Button } from "~/components/ui/button.tsx";
import { useRoom } from "~/hooks/use-room.ts";

/** Your own move, and for the host the table's latest one. */
export function UndoButtons() {
  const { you, isHost, canUndo, canTakeBack, undo, takeBack } = useRoom();
  return (
    <>
      {you && canTakeBack.includes(you) && (
        <Button onClick={takeBack} size="sm" variant="text">
          Undo my move
        </Button>
      )}
      {isHost && canUndo && (
        <Button onClick={undo} size="sm" variant="text">
          Undo last
        </Button>
      )}
    </>
  );
}

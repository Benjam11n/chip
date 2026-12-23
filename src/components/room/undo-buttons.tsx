import { Button } from "~/components/ui/button.tsx";
import { useRoom } from "~/hooks/use-room.ts";

/** Your own move, and for the host the table's latest one. */
export function UndoButtons() {
  const { you, isHost, lastMoveBy, canTakeBack, undo, takeBack } = useRoom();
  const hostCanUndo = isHost && lastMoveBy !== null;
  // When the host moved last, both buttons would undo the same thing.
  const own = you && canTakeBack.includes(you) && !(hostCanUndo && lastMoveBy === you);
  return (
    <>
      {own && (
        <Button onClick={takeBack} size="sm" variant="text">
          Undo my move
        </Button>
      )}
      {hostCanUndo && (
        <Button onClick={undo} size="sm" variant="text">
          Undo last move
        </Button>
      )}
    </>
  );
}

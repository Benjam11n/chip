import { Dialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";

import { buttonClass } from "./button.tsx";

/** A sheet from the bottom on phones and a centred dialog on larger screens. */
export function Sheet({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-well/75 backdrop-blur-sm transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] max-w-md flex-col rounded-t-3xl bg-rise pb-[env(safe-area-inset-bottom)] shadow-2xl ring-1 ring-line transition duration-300 ease-out data-ending-style:translate-y-full data-starting-style:translate-y-full sm:bottom-auto sm:top-[10dvh] sm:max-h-[80dvh] sm:rounded-3xl sm:data-ending-style:translate-y-4 sm:data-ending-style:opacity-0 sm:data-starting-style:translate-y-4 sm:data-starting-style:opacity-0">
          <div className="flex items-center justify-between py-3 pr-3 pl-6">
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            <Dialog.Close className={buttonClass("text", "sm")}>Close</Dialog.Close>
          </div>
          <div className="flex min-h-0 flex-col overflow-y-auto overscroll-contain px-6 pb-6">
            {children}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

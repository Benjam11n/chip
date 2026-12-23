import { Toast } from "@base-ui/react/toast";

/** Draws the messages added through the nearest `Toast.Provider`. */
export function Toasts() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-60 flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <Toast.Root
            className="pointer-events-auto rounded-xl bg-fg px-4 py-3 font-medium text-ground shadow-xl transition duration-300 ease-out data-ending-style:-translate-y-4 data-ending-style:opacity-0 data-starting-style:-translate-y-4 data-starting-style:opacity-0"
            key={toast.id}
            swipeDirection="up"
            toast={toast}
          >
            <Toast.Title className="text-[15px]" />
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

import { MessagePage } from "~/components/ui/message-page.tsx";

export const TableNotFound = () => (
  <MessagePage
    body="Check the code with your host. Tables are deleted after a week without play."
    title="That table isn't here"
  />
);

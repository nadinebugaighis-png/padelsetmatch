import { messageParts } from "@/lib/message-links";
import { isNative, openExternal } from "@/lib/native";

/** Links have their own tap target, separate from the bubble's action menu. */
export function MessageText({ body }: { body: string }) {
  return <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{messageParts(body).map((part, index) => part.href ? (
    <a
      key={index}
      href={part.href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2 decoration-current cursor-pointer"
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        if (isNative()) {
          event.preventDefault();
          void openExternal(part.href!);
        }
      }}
    >{part.text}</a>
  ) : part.text)}</span>;
}
import { Message } from "@/types";

interface ChatMessageProps {
  message: Message;
  avatar: string;
  name: string;
}

export default function ChatMessage({
  message,
  avatar,
  name,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""} mb-5`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-lg flex-shrink-0">
          {avatar}
        </div>
      )}
      <div className={`max-w-[75%] ${isUser ? "items-end" : "items-start"}`}>
        {!isUser && (
          <p className="text-xs text-gray-400 mb-1 ml-1">{name}</p>
        )}
        <div
          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap
            ${
              isUser
                ? "bg-primary-500 text-white rounded-br-md"
                : "bg-gray-100 text-gray-800 rounded-bl-md"
            }`}
        >
          {message.content}
          {isUser ? "" : message.content.length === 0 && <Cursor />}
        </div>
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm text-gray-500 flex-shrink-0">
          🎮
        </div>
      )}
    </div>
  );
}

function Cursor() {
  return (
    <span className="inline-block w-0.5 h-4 bg-primary-500 animate-pulse ml-0.5 align-middle" />
  );
}

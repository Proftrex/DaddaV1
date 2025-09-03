interface Message {
  id: string;
  message: string;
  sentAt: string;
  sender: {
    firstName: string;
    lastName: string;
  };
}

interface ChatBubbleProps {
  message: Message;
  isCurrentUser: boolean;
  "data-testid"?: string;
}

export default function ChatBubble({ message, isCurrentUser, "data-testid": dataTestId }: ChatBubbleProps) {
  const initials = `${message.sender.firstName?.[0] || ''}${message.sender.lastName?.[0] || ''}`;
  const time = new Date(message.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isCurrentUser) {
    return (
      <div className="flex items-start space-x-3 justify-end" data-testid={dataTestId}>
        <div className="flex-1">
          <div className="bg-primary text-primary-foreground rounded-lg p-3 max-w-xs ml-auto">
            <p className="text-sm">{message.message}</p>
          </div>
          <div className="text-right">
            <span className="text-xs text-muted-foreground mt-1">{time}</span>
          </div>
        </div>
        <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center text-xs font-semibold">
          {initials}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start space-x-3" data-testid={dataTestId}>
      <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold text-xs">
        {initials}
      </div>
      <div className="flex-1">
        <div className="bg-card border border-border rounded-lg p-3 max-w-xs">
          <p className="text-sm">{message.message}</p>
        </div>
        <span className="text-xs text-muted-foreground mt-1">{time}</span>
      </div>
    </div>
  );
}

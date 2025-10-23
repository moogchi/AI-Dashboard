import { useState } from "react";
import { Send, Mic, MicOff } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

interface AIInputProps {
  onSubmit: (message: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function AIInput({ onSubmit, placeholder = "Ask me anything...", className = "", disabled = false }: AIInputProps) {
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);

  const handleSubmit = () => {
    if (input.trim() && !disabled) {
      onSubmit(input);
      setInput("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const toggleVoice = () => {
    setIsListening(!isListening);
    // In a real app, this would start/stop speech recognition
    if (!isListening) {
      setTimeout(() => {
        setIsListening(false);
        setInput("What's on my schedule today?");
      }, 2000);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={isListening ? "Listening..." : placeholder}
        className="min-h-[100px] pr-24 resize-none"
        disabled={disabled}
      />
      <div className="absolute bottom-3 right-3 flex gap-2">
        <Button
          size="icon"
          variant={isListening ? "default" : "ghost"}
          onClick={toggleVoice}
          type="button"
          disabled={disabled}
        >
          {isListening ? (
            <MicOff className="w-4 h-4" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </Button>
        <Button
          size="icon"
          onClick={handleSubmit}
          disabled={!input.trim() || disabled}
          type="button"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

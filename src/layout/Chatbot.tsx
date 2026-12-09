import { useEffect, useRef, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Fade,
  IconButton,
  Paper,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PersonIcon from "@mui/icons-material/Person";
import SendIcon from "@mui/icons-material/Send";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";

import { useChat } from "../api";
import * as recipes from "../theme/recipes";

interface ChatMessage {
  sender: "user" | "bot";
  text: string;
}

const STORAGE_KEY = "mobillm_chat_history";
const GREETING: ChatMessage = {
  sender: "bot",
  text: "👋 Hi! I'm MobiLLM, your GenAI assistant. How can I help you today?",
};

function loadHistory(): ChatMessage[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) && saved.length > 0 ? saved : [GREETING];
  } catch {
    // Storage unavailable or corrupt: start fresh.
    return [GREETING];
  }
}

/** Floating MobiLLM chat, available on every page. History survives reloads. */
export default function Chatbot() {
  const theme = useTheme();
  const c = theme.custom;
  const chat = useChat();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Persisting history is best-effort.
    }
  }, [messages]);

  // Keep the latest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, chat.isPending, open]);

  const send = async () => {
    const text = input.trim();
    if (!text || chat.isPending) return;
    setMessages((prev) => [...prev, { sender: "user", text }]);
    setInput("");
    try {
      const reply = await chat.mutateAsync(text);
      setMessages((prev) => [...prev, { sender: "bot", text: reply.output }]);
    } catch (e) {
      const reason = e instanceof Error ? `: ${e.message}` : "";
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: `Error: could not get reply${reason}` },
      ]);
    }
  };

  const avatar = (sender: ChatMessage["sender"]) => (
    <Avatar
      sx={{
        bgcolor: sender === "user" ? c.chatUserBubble : c.chatBotBubble,
        border: sender === "bot" ? c.outlineBorder : "none",
        width: 32,
        height: 32,
      }}
    >
      {sender === "user" ? (
        <PersonIcon sx={{ color: c.textOnPrimary }} />
      ) : (
        <SupportAgentIcon sx={{ color: c.accentStrong }} />
      )}
    </Avatar>
  );
  const bubbleSx = (sender: ChatMessage["sender"]) => ({
    bgcolor: sender === "user" ? c.chatUserBubble : c.chatBotBubble,
    color: sender === "user" ? c.textOnPrimary : c.textPrimary,
    px: 2,
    py: 1,
    borderRadius: 2,
    fontSize: 15,
    boxShadow: c.shadowBubble,
    border: sender === "user" ? `1px solid ${c.borderStrong}` : `1px solid ${c.border}`,
  });
  const headerButtonSx = {
    color: c.textOnPrimary,
    "&:hover": { backgroundColor: c.hoverOnPrimary },
  };

  return (
    <Box sx={{ position: "fixed", bottom: 32, right: 32, zIndex: 1300 }}>
      <Fade in={!open}>
        <IconButton
          aria-label="Open MobiLLM chat"
          size="large"
          onClick={() => setOpen(true)}
          sx={{
            background: c.fabBg,
            color: c.textOnPrimary,
            boxShadow: c.shadowFab,
            backdropFilter: "blur(6px)",
            border: c.panelBorder,
            "&:hover": { backgroundColor: c.primaryHover },
          }}
        >
          <ChatBubbleOutlineIcon fontSize="large" />
        </IconButton>
      </Fade>

      <Fade in={open} unmountOnExit>
        <Paper
          role="dialog"
          aria-label="MobiLLM Chat"
          elevation={8}
          sx={{
            position: "absolute",
            bottom: 0,
            right: 0,
            width: 400,
            height: 500,
            display: "flex",
            flexDirection: "column",
            borderRadius: 4,
            overflow: "hidden",
            ...recipes.overlaySx(theme),
            backdropFilter: "blur(12px)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: c.chatHeaderGradient,
              px: 2,
              py: 1.2,
              borderBottom: `1px solid ${c.border}`,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <SupportAgentIcon sx={{ fontSize: 28, color: c.accentStrong }} />
              <Typography variant="subtitle1" fontWeight="bold" sx={{ color: c.textOnPrimary }}>
                MobiLLM Chat
              </Typography>
            </Box>
            <Box>
              <IconButton
                size="small"
                aria-label="Clear chat history"
                title="Clear chat history"
                onClick={() => setMessages([GREETING])}
                sx={headerButtonSx}
              >
                <DeleteOutlineIcon />
              </IconButton>
              <IconButton
                size="small"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
                sx={headerButtonSx}
              >
                <CloseIcon />
              </IconButton>
            </Box>
          </Box>

          <Box
            sx={{
              flex: 1,
              p: 2,
              overflowY: "auto",
              bgcolor: c.bgSunken,
              display: "flex",
              flexDirection: "column",
              gap: 1.5,
            }}
          >
            {messages.map((msg, idx) => (
              <Box
                key={idx}
                sx={{
                  display: "flex",
                  flexDirection: msg.sender === "user" ? "row-reverse" : "row",
                  alignItems: "flex-end",
                  gap: 1,
                }}
              >
                {avatar(msg.sender)}
                <Box sx={{ ...bubbleSx(msg.sender), maxWidth: "75%", whiteSpace: "pre-line" }}>
                  {msg.text}
                </Box>
              </Box>
            ))}
            {chat.isPending && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
                {avatar("bot")}
                <Box sx={{ ...bubbleSx("bot"), border: c.outlineBorder }}>
                  <CircularProgress size={18} sx={{ mr: 1, color: c.accentStrong }} /> MobiLLM is
                  thinking...
                </Box>
              </Box>
            )}
            <div ref={endRef} />
          </Box>

          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            sx={{
              display: "flex",
              alignItems: "center",
              p: 1.2,
              borderTop: `1px solid ${c.border}`,
              bgcolor: c.bgSubtle,
              gap: 1,
            }}
          >
            <TextField
              size="small"
              placeholder="Type your message…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              slotProps={{ htmlInput: { "aria-label": "Chat message" } }}
              autoFocus
              sx={{
                flex: 1,
                bgcolor: c.bgInput,
                borderRadius: 2,
                "& .MuiOutlinedInput-root": { pr: 0, color: c.textPrimary },
                "& .MuiInputBase-input::placeholder": { color: c.textMuted, opacity: 1 },
                "& .MuiOutlinedInput-notchedOutline": { borderColor: c.borderStrong },
                "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: c.inputBorderHover,
                },
                "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
                  borderColor: c.accentStrong,
                  borderWidth: 2,
                },
              }}
            />
            <Button
              type="submit"
              variant="contained"
              endIcon={<SendIcon />}
              disabled={!input.trim() || chat.isPending}
              sx={{
                minWidth: 0,
                px: 2,
                borderRadius: 2,
                boxShadow: 1,
                "&.Mui-disabled": { backgroundColor: c.btnDisabledBg, color: c.btnDisabledText },
              }}
            >
              Send
            </Button>
          </Box>
        </Paper>
      </Fade>
    </Box>
  );
}

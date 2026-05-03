"use client";

import { useState } from "react";
import { useAIContext } from "ambient-context";

export function ChatButton() {
  const { getContext } = useAIContext();
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<string>("");

  const handleOpen = () => {
    setSnapshot(getContext());
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        style={{
          position: "fixed",
          right: 24,
          bottom: 24,
          padding: "14px 22px",
          borderRadius: 999,
          border: "none",
          background: "#111",
          color: "#fff",
          fontSize: 15,
          fontWeight: 600,
          boxShadow: "0 6px 20px rgba(0,0,0,0.18)",
          cursor: "pointer",
        }}
      >
        Open chat
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Chat snapshot"
          style={{
            position: "fixed",
            right: 24,
            bottom: 88,
            width: 380,
            maxHeight: "60vh",
            overflow: "auto",
            background: "#fff",
            border: "1px solid #e5e5e5",
            borderRadius: 12,
            padding: 20,
            boxShadow: "0 8px 28px rgba(0,0,0,0.18)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <strong style={{ fontSize: 14 }}>Ambient context snapshot</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{
                border: "none",
                background: "transparent",
                fontSize: 18,
                cursor: "pointer",
                color: "#666",
              }}
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <p style={{ color: "#666", fontSize: 12, margin: "0 0 12px" }}>
            This is the string that would be prepended to your LLM system
            prompt at the moment you opened the chat.
          </p>
          <pre
            style={{
              margin: 0,
              padding: 12,
              background: "#f5f5f5",
              borderRadius: 8,
              fontSize: 12,
              lineHeight: 1.5,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {snapshot}
          </pre>
        </div>
      )}
    </>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

interface InternalAIContextValue {
  register: (key: string, context: string) => void;
  unregister: (key: string) => void;
  getContext: () => string;
}

const AIContextInternal = createContext<InternalAIContextValue | null>(null);

export interface AIContextProviderProps {
  children: ReactNode;
  /**
   * Optional baseline context describing the page itself,
   * e.g. "Product detail page for SKU ABC-123" or
   * "Events index — filter: NYC, date: this weekend".
   */
  pageContext?: string;
}

export function AIContextProvider({
  children,
  pageContext,
}: AIContextProviderProps) {
  const mapRef = useRef<Map<string, string>>(new Map());
  const pageContextRef = useRef<string | undefined>(pageContext);
  pageContextRef.current = pageContext;

  const register = useCallback((key: string, context: string) => {
    mapRef.current.set(key, context);
  }, []);

  const unregister = useCallback((key: string) => {
    mapRef.current.delete(key);
  }, []);

  const getContext = useCallback((): string => {
    const visible = Array.from(mapRef.current.values());
    const lines: string[] = [];
    if (pageContextRef.current) {
      lines.push(`Page: ${pageContextRef.current}`);
      lines.push("");
    }
    if (visible.length > 0) {
      lines.push("Currently visible:");
      for (const item of visible) {
        lines.push(`- ${item}`);
      }
    } else {
      lines.push("Currently visible: (nothing)");
    }
    return lines.join("\n");
  }, []);

  const value = useMemo<InternalAIContextValue>(
    () => ({ register, unregister, getContext }),
    [register, unregister, getContext],
  );

  return (
    <AIContextInternal.Provider value={value}>
      {children}
    </AIContextInternal.Provider>
  );
}

export interface AIContextValue {
  /**
   * Returns a single string snapshot of all currently visible
   * component contexts, prefixed with the page-level baseline.
   * Called at chat-open time. Does not subscribe.
   */
  getContext: () => string;
}

export function useAIContext(): AIContextValue {
  const ctx = useContext(AIContextInternal);
  if (!ctx) {
    throw new Error(
      "useAIContext must be used within an <AIContextProvider>.",
    );
  }
  return { getContext: ctx.getContext };
}

export function useInternalAIContext(): InternalAIContextValue {
  const ctx = useContext(AIContextInternal);
  if (!ctx) {
    throw new Error(
      "useRegisterAIContext must be used within an <AIContextProvider>.",
    );
  }
  return ctx;
}

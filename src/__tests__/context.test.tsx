import { describe, it, expect } from "vitest";
import { render, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { AIContextProvider, useAIContext } from "../context";

function Wrapper({ children }: { children: ReactNode }) {
  return <AIContextProvider>{children}</AIContextProvider>;
}

function PageWrapper({
  pageContext,
  children,
}: {
  pageContext: string;
  children: ReactNode;
}) {
  return <AIContextProvider pageContext={pageContext}>{children}</AIContextProvider>;
}

describe("AIContextProvider / useAIContext", () => {
  it("useAIContext throws outside of a provider", () => {
    expect(() => renderHook(() => useAIContext())).toThrow(
      /must be used within an <AIContextProvider>/,
    );
  });

  it("returns the empty snapshot when nothing is registered and no pageContext is set", () => {
    const { result } = renderHook(() => useAIContext(), { wrapper: Wrapper });
    expect(result.current.getContext()).toBe("Currently visible: (nothing)");
  });

  it("includes pageContext when set, with the empty visible message below", () => {
    const { result } = renderHook(() => useAIContext(), {
      wrapper: ({ children }) => (
        <PageWrapper pageContext="Sales dashboard">{children}</PageWrapper>
      ),
    });
    expect(result.current.getContext()).toBe(
      "Page: Sales dashboard\n\nCurrently visible: (nothing)",
    );
  });

  it("reflects a changed pageContext on the next call to getContext", () => {
    let snapshot = "";
    function Reader() {
      const { getContext } = useAIContext();
      snapshot = getContext();
      return null;
    }
    const { rerender } = render(
      <AIContextProvider pageContext="A">
        <Reader />
      </AIContextProvider>,
    );
    expect(snapshot).toBe("Page: A\n\nCurrently visible: (nothing)");

    rerender(
      <AIContextProvider pageContext="B">
        <Reader />
      </AIContextProvider>,
    );
    expect(snapshot).toBe("Page: B\n\nCurrently visible: (nothing)");
  });

  it("returns a stable getContext reference across re-renders (no consumer churn)", () => {
    const refs: Array<() => string> = [];
    function Reader() {
      const { getContext } = useAIContext();
      refs.push(getContext);
      return null;
    }
    const { rerender } = render(
      <AIContextProvider>
        <Reader />
      </AIContextProvider>,
    );
    rerender(
      <AIContextProvider>
        <Reader />
      </AIContextProvider>,
    );
    expect(refs.length).toBeGreaterThanOrEqual(2);
    expect(refs[0]).toBe(refs[refs.length - 1]);
  });
});

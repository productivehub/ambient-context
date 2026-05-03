import { describe, it, expect, beforeEach } from "vitest";
import { act, render } from "@testing-library/react";
import { mockAllIsIntersecting } from "react-intersection-observer/test-utils";
import { AIContextProvider, useAIContext } from "../context";
import { useRegisterAIContext } from "../use-register-ai-context";

function Item({ id, text }: { id: string; text: string }) {
  const ref = useRegisterAIContext(id, text);
  return (
    <div ref={ref} data-testid={id}>
      {text}
    </div>
  );
}

interface SnapshotRef {
  current: () => string;
}

function Reader({ snapshotRef }: { snapshotRef: SnapshotRef }) {
  const { getContext } = useAIContext();
  snapshotRef.current = getContext;
  return null;
}

function makeSnapshotRef(): SnapshotRef {
  return { current: () => "" };
}

async function flushIntersection(value: boolean) {
  await act(async () => {
    mockAllIsIntersecting(value);
  });
}

describe("useRegisterAIContext", () => {
  beforeEach(() => {
    mockAllIsIntersecting(false);
  });

  it("does not register while element is not in view", () => {
    const snap = makeSnapshotRef();
    render(
      <AIContextProvider pageContext="page">
        <Reader snapshotRef={snap} />
        <Item id="a" text="alpha" />
      </AIContextProvider>,
    );
    expect(snap.current()).toBe(
      "Page: page\n\nCurrently visible: (nothing)",
    );
  });

  it("registers each visible item in render order when they enter the viewport", async () => {
    const snap = makeSnapshotRef();
    render(
      <AIContextProvider pageContext="page">
        <Reader snapshotRef={snap} />
        <Item id="a" text="alpha" />
        <Item id="b" text="beta" />
      </AIContextProvider>,
    );

    await flushIntersection(true);

    expect(snap.current()).toBe(
      "Page: page\n\nCurrently visible:\n- alpha\n- beta",
    );
  });

  it("unregisters when the element leaves the viewport", async () => {
    const snap = makeSnapshotRef();
    render(
      <AIContextProvider>
        <Reader snapshotRef={snap} />
        <Item id="a" text="alpha" />
      </AIContextProvider>,
    );

    await flushIntersection(true);
    expect(snap.current()).toBe("Currently visible:\n- alpha");

    await flushIntersection(false);
    expect(snap.current()).toBe("Currently visible: (nothing)");
  });

  it("unregisters on unmount", async () => {
    const snap = makeSnapshotRef();
    const { rerender } = render(
      <AIContextProvider>
        <Reader snapshotRef={snap} />
        <Item id="a" text="alpha" />
      </AIContextProvider>,
    );
    await flushIntersection(true);
    expect(snap.current()).toBe("Currently visible:\n- alpha");

    rerender(
      <AIContextProvider>
        <Reader snapshotRef={snap} />
      </AIContextProvider>,
    );
    expect(snap.current()).toBe("Currently visible: (nothing)");
  });

  it("updates the registered string when the context prop changes", async () => {
    const snap = makeSnapshotRef();
    const { rerender } = render(
      <AIContextProvider>
        <Reader snapshotRef={snap} />
        <Item id="a" text="first" />
      </AIContextProvider>,
    );
    await flushIntersection(true);
    expect(snap.current()).toBe("Currently visible:\n- first");

    rerender(
      <AIContextProvider>
        <Reader snapshotRef={snap} />
        <Item id="a" text="second" />
      </AIContextProvider>,
    );
    expect(snap.current()).toBe("Currently visible:\n- second");
  });

  it("does not re-render context consumers on viewport changes", async () => {
    let consumerRenders = 0;
    function CountingReader() {
      useAIContext();
      consumerRenders++;
      return null;
    }

    render(
      <AIContextProvider>
        <CountingReader />
        <Item id="a" text="alpha" />
        <Item id="b" text="beta" />
      </AIContextProvider>,
    );
    const baseline = consumerRenders;

    await flushIntersection(true);
    await flushIntersection(false);
    await flushIntersection(true);

    expect(consumerRenders).toBe(baseline);
  });

  it("throws when used outside an AIContextProvider", () => {
    const spy = console.error;
    // suppress React's expected error log for this assertion
    console.error = () => {};
    try {
      expect(() =>
        render(<Item id="a" text="alpha" />),
      ).toThrow(/must be used within an <AIContextProvider>/);
    } finally {
      console.error = spy;
    }
  });
});

# ambient-context

**A whitepaper on giving AI chatbots passive awareness of what a user is currently looking at.**

---

## Abstract

AI assistants embedded in modern web applications are fundamentally context-blind: they receive a user's question without knowing which page rendered it, which components are scrolled into view, or which filters are applied. Today, developers paper over this gap by manually plumbing page state into every prompt — a brittle approach that breaks down as pages grow more dynamic. `ambient-context` is a small React library that gives chatbots an ambient, viewport-aware understanding of what the user is actually looking at, with a single hook call per component and zero runtime coupling to any LLM SDK.

---

## 1. The Problem

### 1.1 Chat UIs are amnesiacs

When a user opens an AI chat overlay on a product page, on a dashboard, or on a search results screen, the chat itself sees only the message they typed. It does not know:

- Which page the user is on
- Which list of items is currently rendered
- Which row, card, or chart is in the viewport
- Which filters, date ranges, or selections are active
- What dynamic state the page has accumulated since load

The user, however, expects the assistant to "just see" the page — because they can. The mismatch produces the familiar experience of asking "what's a cheaper alternative to this?" and getting "I don't know which product you mean."

### 1.2 Manual plumbing doesn't scale

The conventional fix is to assemble a system-prompt string at chat-open time by hand: read the URL, pull the active filter store, look up the current product ID, stringify it all, prepend it. This works on a single page. It compounds badly:

- Every new component that adds page state needs to remember to register itself with the chat's prompt builder.
- Page transitions, route changes, modals, and drawers each introduce new sources of context that must be wired in.
- Refactors that move state break the prompt silently — the chat does not error, it just gets dumber.
- Long lists make the problem acute: a 200-item grid cannot dump all 200 items into the system prompt, so developers either send too much (cost, latency, distraction) or too little (the wrong answer).

The result is that "make the chatbot smarter about the page" becomes a recurring tax on every feature shipped.

### 1.3 Where existing tools stop short

| Tool | What it does | Why it doesn't solve this |
|---|---|---|
| Vercel AI SDK | Streams chat completions, wires tools, manages messages | Has no opinion about *page* context — you still build the system prompt yourself |
| LangChain memory | Persists conversation memory across turns | Memory of past *messages*, not awareness of present *UI* |
| RAG / vector search | Retrieves passages from a corpus | Retrieves from a static index — your live, scrolling viewport isn't an index |
| Tool calling | Lets the LLM ask for data on demand | Round-trip latency on every question, and the model has to know what to ask for |

None of these answer the question "what is the user looking at *right now*?"

---

## 2. The Solution

`ambient-context` introduces a small, layered model:

1. **Page-level baseline context.** A static description set by the developer at the route level: "Product detail page for SKU 12345" or "Events index, filtered to New York."
2. **Component-level context.** A short, plain-string description registered by individual components when they enter the viewport, and unregistered when they leave. Each component contributes only when visible.
3. **Aggregation layer.** A `useRef`-backed `Map` lives inside a single React provider. Registrations and unregistrations mutate the map directly — never through `setState` — so no consumer ever re-renders due to scroll.
4. **Snapshot injection.** When the chat opens, `getContext()` is called once. It walks the map and produces a single string that gets prepended to the system prompt. After the message sends, the snapshot is discarded.

The contract is simple: components describe *themselves* in plain language, only while they are visible, and the chat reads the current snapshot at the moment a question is asked.

### 2.1 Why string, not JSON

Context is consumed by an LLM, not parsed by a program. Plain strings let component authors write the description the way they would want the model to read it: "Mango Wood Side Table — $189 — in stock." Forcing JSON adds ceremony, encourages over-structuring, and produces worse generations.

### 2.2 Why a snapshot, not a subscription

The chat does not need a live feed of viewport changes — it needs to know what was on screen at the instant the user pressed send. A snapshot is cheaper, simpler, and avoids race conditions where the model reasons about state that was already gone by the time it generated tokens.

### 2.3 Data flow

```mermaid
flowchart TD
    A[Page loads] --> B[AIContextProvider mounts<br/>creates ref-backed Map]
    B --> C[Components mount<br/>each calls useRegisterAIContext]
    C --> D{IntersectionObserver<br/>threshold 0.1}
    D -->|in view| E["Map.set(key, context)"]
    D -->|out of view| F["Map.delete(key)"]
    E --> G[User scrolls]
    F --> G
    G --> D
    G --> H[User clicks ChatButton]
    H --> I["getContext() walks Map<br/>builds snapshot string"]
    I --> J[Prepend to system prompt]
    J --> K[Send to LLM]
    K --> L[Response uses<br/>ambient context]
```

---

## 3. Architecture

### 3.1 Components

```mermaid
graph LR
    Provider["AIContextProvider<br/>(ref-backed Map + pageContext)"]
    Register["useRegisterAIContext(key, context)"]
    Read["useAIContext()"]
    IO["react-intersection-observer<br/>threshold: 0.1"]
    Map[("Map ref<br/>key → context string")]
    Chat["ChatButton /<br/>chat surface"]
    LLM(("LLM"))

    Provider -->|context value| Register
    Provider -->|context value| Read
    Register -->|wraps| IO
    IO -->|inView true / false| Register
    Register -->|set / delete| Map
    Read -->|getContext()| Map
    Read --> Chat
    Chat -->|system prompt| LLM
```

### 3.2 Lifecycle

```mermaid
sequenceDiagram
    participant C as Component
    participant H as useRegisterAIContext
    participant IO as IntersectionObserver
    participant M as Map ref
    participant U as User
    participant Chat as ChatButton
    participant LLM

    C->>H: mount with key + context string
    H->>IO: observe ref'd element
    Note over IO: element below the fold
    IO-->>H: inView = false
    Note over M: nothing registered for key

    U->>U: scrolls down
    IO-->>H: inView = true
    H->>M: map.set(key, context)

    U->>U: scrolls past
    IO-->>H: inView = false
    H->>M: map.delete(key)

    U->>Chat: opens chat, types question
    Chat->>H: getContext()
    H->>M: read all entries
    M-->>H: snapshot string
    H-->>Chat: "Visible on page: ..."
    Chat->>LLM: system prompt + user message
    LLM-->>Chat: context-aware reply
```

### 3.3 Design decisions

| Decision | Choice | Rationale |
|---|---|---|
| State container | `useRef<Map>` instead of `useState` | Mutations don't trigger re-renders. Scroll-heavy pages would otherwise re-render every consumer of the provider on every viewport change. |
| Visibility threshold | `0.1` | Registers a component once 10% is visible. High enough to ignore one-pixel sliver crossings; low enough to catch tall components whose top is below the fold. |
| Context shape | Plain string, not JSON | LLMs read prose, not schemas. Authors write what they want the model to see, no serialization layer in the middle. |
| Read model | Snapshot via `getContext()` at chat-open time | The chat needs the state at the moment the user hit send, not a live subscription. Avoids tearing and async drift. |
| Page baseline | `pageContext` prop on provider | Lets developers set route-level context once, with component context layered on top. |
| AI dependency | None | The library produces a string. It is agnostic to OpenAI, Anthropic, Vercel AI SDK, LangChain, or anything else. |
| Peer deps | `react >= 18`, `react-intersection-observer` | React 18+ for concurrent rendering compatibility. `react-intersection-observer` is the de facto wrapper around the IntersectionObserver API. |

---

## 4. API Reference

### `AIContextProvider`

```ts
interface AIContextProviderProps {
  children: React.ReactNode;
  /**
   * Optional baseline context describing the page itself,
   * e.g. "Product detail page for SKU ABC-123" or
   * "Events index — filter: NYC, date: this weekend".
   */
  pageContext?: string;
}

declare const AIContextProvider: React.FC<AIContextProviderProps>;
```

### `useRegisterAIContext`

```ts
/**
 * Registers a component's description in the ambient context map
 * while the component's element is intersecting the viewport.
 *
 * Returns a ref callback to attach to the element you want observed.
 *
 * @param key     stable string key — usually a product id, row id, etc.
 * @param context plain-string description to expose to the LLM
 */
declare function useRegisterAIContext(
  key: string,
  context: string,
): (node: Element | null) => void;
```

### `useAIContext`

```ts
interface AIContextValue {
  /**
   * Returns a single string snapshot of all currently visible
   * component contexts, prefixed with the page-level baseline.
   * Called at chat-open time. Does not subscribe.
   */
  getContext: () => string;
}

declare function useAIContext(): AIContextValue;
```

The returned snapshot has a stable, model-friendly shape:

```
Page: <pageContext>

Currently visible:
- <context for key 1>
- <context for key 2>
- ...
```

---

## 5. Usage Examples

### 5.1 E-commerce — product listing

```tsx
// app/products/page.tsx
<AIContextProvider pageContext="Products index — category: kitchen, sort: price asc">
  <ProductGrid>
    {products.map((p) => (
      <ProductCard key={p.id} product={p} />
    ))}
  </ProductGrid>
  <ChatButton />
</AIContextProvider>

// components/ProductCard.tsx
function ProductCard({ product }: { product: Product }) {
  const ref = useRegisterAIContext(
    product.id,
    `${product.name} — $${product.price} — ${product.inStock ? "in stock" : "sold out"}`,
  );
  return <article ref={ref}>{/* ... */}</article>;
}
```

When the user asks *"which of these is the cheapest?"*, the chat sees only the products currently in the viewport — not all 200 items in the grid.

### 5.2 Event ticketing — filters + cards

```tsx
<AIContextProvider
  pageContext={`Events page — city: ${city}, date: ${selectedDate}, genre: ${genre}`}
>
  <EventList>
    {events.map((e) => (
      <EventCard key={e.id} event={e} />
    ))}
  </EventList>
  <ChatButton />
</AIContextProvider>

function EventCard({ event }: { event: Event }) {
  const ref = useRegisterAIContext(
    event.id,
    `${event.name} at ${event.venue} on ${event.date}, from $${event.minPrice}`,
  );
  return <article ref={ref}>{/* ... */}</article>;
}
```

A question like *"which one starts earliest?"* resolves against just the cards on screen, with the active filters from `pageContext` carried along.

### 5.3 Dashboard — visible charts and metric cards

```tsx
<AIContextProvider pageContext="Sales dashboard — Q2 2026, region: EMEA">
  <MetricCard id="mrr"     label="MRR"     value="$1.2M" delta="+8.4% MoM" />
  <MetricCard id="churn"   label="Churn"   value="2.1%"  delta="-0.3pp"   />
  <RevenueChart id="revenue-chart" series={revenueSeries} />
  <ChatButton />
</AIContextProvider>

function MetricCard({ id, label, value, delta }: MetricCardProps) {
  const ref = useRegisterAIContext(id, `Metric ${label}: ${value} (${delta})`);
  return <div ref={ref}>{/* ... */}</div>;
}
```

The chat answers *"what's driving the change?"* with awareness of which metrics and charts are actually on screen at the moment of the question.

---

## 6. Comparison to Alternatives

| | No context | Manual prompt injection | RAG | LangChain memory | **ambient-context** |
|---|:-:|:-:|:-:|:-:|:-:|
| Knows current page | — | If wired | — | — | ✅ |
| Knows visible components | — | If hand-wired per component | — | — | ✅ automatic |
| Per-component effort | — | High | — | — | One hook call |
| Re-renders on scroll | — | Often | — | — | Zero |
| LLM SDK lock-in | — | None | None | LangChain | None |
| Stays accurate during refactors | — | Brittle | — | — | Component-local |
| Required infra | None | None | Vector DB | LangChain runtime | None |
| Latency impact | None | None | Extra round-trip | None | None |

---

## 7. Roadmap

- **v0.1 — Core.** `AIContextProvider`, `useRegisterAIContext`, `useAIContext`, plus a `ChatButton` example wired to a generic LLM endpoint.
- **v0.2 — Priority and weighting.** Registrations can declare a relative importance so high-signal items are favored when context is trimmed for a token budget.
- **v0.3 — Debug overlay.** A dev-only floating panel that visualizes which keys are currently registered, what their strings are, and the rendered snapshot. Toggleable via env flag.
- **v1.0 — Cross-framework.** Adapters for Vue and Svelte, plus React Native support using the platform-native visibility primitives. Stable public API.

---

## 8. Repository Structure

```
ambient-context/
├── WHITEPAPER.md
├── README.md
├── LICENSE
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── .gitignore
├── src/
│   ├── index.ts                      # public exports
│   ├── context.tsx                   # AIContextProvider, useAIContext
│   └── use-register-ai-context.ts    # registration hook
└── examples/
    └── nextjs/
        ├── package.json
        ├── tsconfig.json
        ├── next.config.js
        ├── app/
        │   ├── layout.tsx
        │   ├── page.tsx
        │   └── components/
        │       ├── ProductCard.tsx
        │       └── ChatButton.tsx
        └── README.md
```

---

`ambient-context` is MIT-licensed.
Upstream: [`productivehub/ambient-context`](https://github.com/productivehub/ambient-context).
Development fork: [`segevsh/ambient-context`](https://github.com/segevsh/ambient-context).
